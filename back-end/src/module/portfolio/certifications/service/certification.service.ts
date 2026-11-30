import { randomUUID } from "node:crypto";
import type Certification from "../../../../shared/database/certification/certification.entity";
import type Language from "../../../../shared/database/language/language.entity";
import {
  createObject,
  deleteObject,
  objectPathFromUrl,
} from "../../../../shared/object-storage/object_storage";
import {
  type CertificationError,
  certificationNotFound,
  languageNotFound,
  titleTaken,
  userNotFound,
} from "../errors/certification.errors";
import type CertificationRepository from "../repository/certification.repository";
import {
  type ListQuery,
  type TranslationInput,
  validateCertificationId,
  validateCreateParts,
  validateLanguageQuery,
  validateListQuery,
  validatePublicCertificationId,
  validateUpdateParts,
  validateUserId,
} from "../validators/certification.validators";

type Validation<T> = { value: T } | { error: CertificationError };
type CertificationDocumentStorage = {
  createObject(
    remotePath: string,
    data: Buffer,
    contentType?: string,
    contentDisposition?: string,
  ): Promise<string>;
  deleteObject(remotePath: string): Promise<void>;
};
type TranslationResponse = { language: string; title: string; description: string };
export type CertificationResponse = {
  id: string;
  documentUrl: string;
  translation: TranslationResponse;
};
export type CertificationMutationResponse = {
  id: string;
  documentUrl: string;
  translations: TranslationResponse[];
};
type ListResult = {
  items: CertificationResponse[];
  limit: number;
  page: number;
  total: number;
};

const defaultStorage: CertificationDocumentStorage = { createObject, deleteObject };

function unwrap<T>(result: Validation<T>): T {
  if ("error" in result) {
    throw result.error;
  }
  return result.value;
}

function isUniqueViolation(error: unknown): boolean {
  const candidate = error as { code?: string; driverError?: { code?: string } };
  return candidate.code === "23505" || candidate.driverError?.code === "23505";
}

export default class CertificationService {
  constructor(
    private readonly repository: CertificationRepository,
    private readonly storage: CertificationDocumentStorage = defaultStorage,
  ) {}

  private async findOwnedCertification(userId: string, id: string): Promise<Certification> {
    unwrap(validateCertificationId(id));
    const certification = await this.repository.findById(id);
    if (certification == null || certification.userId !== userId) {
      throw certificationNotFound();
    }
    return certification;
  }

  private async uploadDocument(userId: string, document: Buffer): Promise<string> {
    return this.storage.createObject(
      `${userId}/certifications/${randomUUID()}.pdf`,
      document,
      "application/pdf",
      "attachment",
    );
  }

  private async removeStoredDocument(documentUrl: string): Promise<void> {
    try {
      await this.storage.deleteObject(objectPathFromUrl(documentUrl));
    } catch (error) {
      console.error("!!! Orphaned certification document :\n", documentUrl, error);
    }
  }

  private async assertAvailableTitle(
    userId: string,
    languageId: string,
    title: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.repository.findByUserAndTitle(userId, languageId, title, excludeId);
    if (existing != null) {
      throw titleTaken();
    }
  }

  private toLanguage(languages: Language[], name: string): Language {
    const language = languages.find((candidate) => candidate.name === name);
    if (language == null) {
      throw languageNotFound();
    }
    return language;
  }

  private toTranslations(
    inputs: TranslationInput[],
    languages: Language[],
  ): { languageId: string; title: string; description: string }[] {
    return inputs.map((input) => {
      const language = this.toLanguage(languages, input.language);
      return {
        languageId: language.id,
        title: input.title,
        description: input.description,
      };
    });
  }

  private toMutationResponse(
    certification: Certification,
    translations: { languageId: string; title: string; description: string }[],
    languages: Language[],
  ): CertificationMutationResponse {
    return {
      id: certification.id,
      documentUrl: certification.documentUrl,
      translations: translations.map((translation) => ({
        language: languages.find((language) => language.id === translation.languageId)?.name ?? "",
        title: translation.title,
        description: translation.description,
      })),
    };
  }

  private toResponse(certification: Certification, language: Language): CertificationResponse {
    const translation = certification.translations?.find(
      (candidate) => candidate.languageId === language.id,
    );
    if (translation == null) {
      throw certificationNotFound();
    }
    return {
      id: certification.id,
      documentUrl: certification.documentUrl,
      translation: {
        language: language.name,
        title: translation.title,
        description: translation.description,
      },
    };
  }

  async create(
    userId: string,
    body: unknown,
    document?: Buffer,
  ): Promise<CertificationMutationResponse> {
    const parts = unwrap(validateCreateParts(body, document));
    const languages = await this.repository.findLanguages();
    const translations = this.toTranslations(parts.translations, languages);
    for (const translation of translations) {
      await this.assertAvailableTitle(userId, translation.languageId, translation.title);
    }
    const id = randomUUID();
    const documentUrl = await this.uploadDocument(userId, parts.document);
    try {
      const certification = await this.repository.create({ id, documentUrl, userId });
      await this.repository.saveTranslations(id, translations);
      return this.toMutationResponse(certification, translations, languages);
    } catch (error) {
      await this.removeStoredDocument(documentUrl);
      if (isUniqueViolation(error)) {
        throw titleTaken();
      }
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    body: unknown,
    document?: Buffer,
  ): Promise<CertificationMutationResponse> {
    const existing = await this.findOwnedCertification(userId, id);
    const parts = unwrap(validateUpdateParts(body, document));
    const languages = await this.repository.findLanguages();
    const translations =
      parts.translations == null ? null : this.toTranslations(parts.translations, languages);
    for (const translation of translations ?? []) {
      await this.assertAvailableTitle(userId, translation.languageId, translation.title, id);
    }
    const documentUrl =
      parts.document == null
        ? existing.documentUrl
        : await this.uploadDocument(userId, parts.document);
    try {
      if (documentUrl !== existing.documentUrl) {
        await this.repository.saveFields(id, { documentUrl });
      }
      if (translations != null) {
        await this.repository.saveTranslations(id, translations);
      }
    } catch (error) {
      if (parts.document != null) {
        await this.removeStoredDocument(documentUrl);
      }
      if (isUniqueViolation(error)) {
        throw titleTaken();
      }
      throw error;
    }
    if (parts.document != null && existing.documentUrl !== documentUrl) {
      await this.removeStoredDocument(existing.documentUrl);
    }
    return this.toMutationResponse(
      { ...existing, documentUrl },
      translations ?? existing.translations,
      languages,
    );
  }

  async remove(userId: string, id: string): Promise<void> {
    const certification = await this.findOwnedCertification(userId, id);
    await this.repository.hardDelete(id);
    await this.removeStoredDocument(certification.documentUrl);
  }

  async list(userId: string, query: unknown): Promise<ListResult> {
    unwrap(validateUserId(userId));
    const user = await this.repository.findUser(userId);
    if (user == null || user.deletedAt != null) {
      throw userNotFound();
    }
    const languages = await this.repository.findLanguages();
    const parsed: ListQuery = unwrap(validateListQuery(query));
    const language = this.toLanguage(languages, parsed.language);
    const { items, total } = await this.repository.findPage(userId, {
      languageId: language.id,
      limit: parsed.limit,
      page: parsed.page,
    });
    return {
      items: items.map((certification) => this.toResponse(certification, language)),
      total,
      page: parsed.page,
      limit: parsed.limit,
    };
  }

  async get(userId: string, id: string, query: unknown): Promise<CertificationResponse> {
    unwrap(validateUserId(userId));
    const user = await this.repository.findUser(userId);
    if (user == null || user.deletedAt != null) {
      throw userNotFound();
    }
    unwrap(validatePublicCertificationId(id));
    const languages = await this.repository.findLanguages();
    const language = this.toLanguage(languages, unwrap(validateLanguageQuery(query)));
    const certification = await this.repository.findOneForUser(userId, id, language.id);
    if (certification == null) {
      throw certificationNotFound();
    }
    return this.toResponse(certification, language);
  }
}
