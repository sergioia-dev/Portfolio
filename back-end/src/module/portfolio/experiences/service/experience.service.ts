import { randomUUID } from "node:crypto";
import type Experience from "../../../../shared/database/experience/experience.entity";
import type Language from "../../../../shared/database/language/language.entity";
import type Tag from "../../../../shared/database/tag/tag.entity";
import {
  createObject,
  deleteObject,
  objectPathFromUrl,
} from "../../../../shared/object-storage/object_storage";
import {
  experienceNotFound,
  invalidField,
  languageNotFound,
  tagNotFound,
  userNotFound,
} from "../errors/experience.errors";
import type ExperienceRepository from "../repository/experience.repository";
import {
  type ExperienceInput,
  type TranslationInput,
  type ValidatedExperienceImage,
  validateExperienceBody,
  validateExperienceId,
  validateImage,
  validateLanguageQuery,
  validateListQuery,
  validateOrderField,
  validateRemoveImageField,
} from "../validators/experience.validators";

export interface ExperienceResponse {
  id: string;
  website_url: string | null;
  start_date: string;
  end_date: string | null;
  image_url: string | null;
  order: number;
  tags: { id: string; name: string }[];
  translation: {
    language: string;
    title: string;
    description: string;
  };
}

export interface ExperiencePage {
  items: ExperienceResponse[];
  meta: {
    userId: string;
    language: string;
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface ExperienceImageStorage {
  createObject: typeof createObject;
  deleteObject: typeof deleteObject;
}

const storage: ExperienceImageStorage = { createObject, deleteObject };

const toLanguage = (languages: Language[], name: string): Language => {
  const language = languages.find((entry) => entry.name === name);
  if (!language) throw languageNotFound();
  return language;
};

const toTranslations = (
  translations: TranslationInput[],
  languages: Language[],
): { languageId: string; title: string; description: string }[] =>
  translations.map((translation) => ({
    languageId: toLanguage(languages, translation.language).id,
    title: translation.title,
    description: translation.description,
  }));

const toTags = (tags: Tag[]): { id: string; name: string }[] =>
  tags.map((tag) => ({ id: tag.id, name: tag.name }));

const toResponse = (experience: Experience, language: Language): ExperienceResponse => {
  const translation = experience.translations.find((entry) => entry.languageId === language.id);
  return {
    id: experience.id,
    website_url: experience.websiteUrl,
    start_date: experience.startDate,
    end_date: experience.endDate,
    image_url: experience.imageUrl,
    order: experience.order,
    tags: toTags(experience.tags ?? []),
    translation: {
      language: language.name,
      title: translation?.title ?? "",
      description: translation?.description ?? "",
    },
  };
};

const toTranslationsOrThrow = (body: unknown, languages: Language[]): ExperienceInput => {
  const validation = validateExperienceBody(
    body,
    languages.map((language) => language.name),
  );
  if ("error" in validation) throw validation.error;
  return validation.value;
};

export default class ExperienceService {
  constructor(
    private readonly repository: ExperienceRepository,
    private readonly imageStorage: ExperienceImageStorage = storage,
  ) {}

  private uploadImage(userId: string, image: ValidatedExperienceImage): Promise<string> {
    return this.imageStorage.createObject(
      `experiences/${userId}/${randomUUID()}`,
      image.buffer,
      image.contentType,
      "attachment",
    );
  }

  private async removeStoredImage(url: string | null): Promise<void> {
    if (!url) return;
    try {
      await this.imageStorage.deleteObject(objectPathFromUrl(url));
    } catch (error) {
      console.error("!!! Error deleting experience image :\n", error);
    }
  }

  private async placeExperience(
    userId: string,
    id: string,
    requestedOrder: number | null,
  ): Promise<number> {
    const others = (await this.repository.findOrderedIds(userId)).filter((entry) => entry !== id);

    if (requestedOrder === null) {
      others.push(id);
    } else {
      const index = requestedOrder - 1;
      if (index < 0 || index > others.length) throw invalidField("order");
      others.splice(index, 0, id);
    }

    await this.repository.renumber(userId, others);
    return others.indexOf(id) + 1;
  }

  private async findOwnedTags(userId: string, tagIds: string[]): Promise<Tag[]> {
    if (tagIds.length === 0) return [];
    const tags = await this.repository.findTags(userId, tagIds);
    if (tags.length !== tagIds.length) throw tagNotFound();
    return tagIds
      .map((tagId) => tags.find((tag) => tag.id === tagId))
      .filter((tag): tag is Tag => tag !== undefined);
  }

  async create(userId: string, body: unknown, image?: Buffer): Promise<{ id: string }> {
    const languages = await this.repository.findLanguages();
    const input = toTranslationsOrThrow(body, languages);

    const orderField = validateOrderField(body);
    if ("error" in orderField) throw orderField.error;

    const imageField = validateImage(image);
    if ("error" in imageField) throw imageField.error;
    const tags = await this.findOwnedTags(userId, input.tagIds);

    const id = randomUUID();
    const order = await this.placeExperience(userId, id, orderField.value);
    const imageUrl = imageField.value ? await this.uploadImage(userId, imageField.value) : null;

    try {
      await this.repository.create({
        id,
        userId,
        websiteUrl: input.websiteUrl,
        startDate: input.startDate,
        endDate: input.endDate,
        imageUrl,
        order,
        translations: toTranslations(input.translations, languages),
      });
      await this.repository.saveTags(
        id,
        tags.map((tag) => tag.id),
      );
    } catch (error) {
      await this.removeStoredImage(imageUrl);
      throw error;
    }

    return { id };
  }

  async update(userId: string, id: string, body: unknown, image?: Buffer): Promise<{ id: string }> {
    validateExperienceId(id);
    const existing = await this.repository.findById(id);
    if (!existing || existing.userId !== userId) throw experienceNotFound();

    const languages = await this.repository.findLanguages();
    const input = toTranslationsOrThrow(body, languages);

    const orderField = validateOrderField(body);
    if ("error" in orderField) throw orderField.error;

    const removeImage = validateRemoveImageField(body);
    if ("error" in removeImage) throw removeImage.error;
    if (removeImage.value && image !== undefined) throw invalidField("remove_image");

    const imageField = validateImage(image);
    if ("error" in imageField) throw imageField.error;
    const tags = await this.findOwnedTags(userId, input.tagIds);

    const previousImage = existing.imageUrl;
    let imageUrl = previousImage;
    if (imageField.value) imageUrl = await this.uploadImage(userId, imageField.value);
    else if (removeImage.value) imageUrl = null;

    const order =
      orderField.value === null
        ? existing.order
        : await this.placeExperience(userId, id, orderField.value);

    await this.repository.saveFields(id, {
      websiteUrl: input.websiteUrl,
      startDate: input.startDate,
      endDate: input.endDate,
      imageUrl,
      order,
    });
    await this.repository.saveTranslations(id, toTranslations(input.translations, languages));
    await this.repository.saveTags(
      id,
      tags.map((tag) => tag.id),
    );

    if (imageUrl !== previousImage) await this.removeStoredImage(previousImage);

    return { id };
  }

  async remove(userId: string, id: string): Promise<void> {
    validateExperienceId(id);
    const existing = await this.repository.findById(id);
    if (!existing || existing.userId !== userId) throw experienceNotFound();
    await this.repository.hardDelete(id);
    await this.removeStoredImage(existing.imageUrl);
  }

  async list(userId: string, query: unknown): Promise<ExperiencePage> {
    validateExperienceId(userId);
    const user = await this.repository.findUser(userId);
    if (!user || user.deletedAt) throw userNotFound();

    const languages = await this.repository.findLanguages();
    const validation = validateListQuery(
      query,
      languages.map((language) => language.name),
    );
    if ("error" in validation) throw validation.error;

    const { language, limit, page, sort } = validation.value;
    const { items, total } = await this.repository.findReadPage(userId, {
      languageId: toLanguage(languages, language).id,
      limit,
      page,
      sort,
    });

    return {
      items: items.map((item) => toResponse(item, toLanguage(languages, language))),
      meta: {
        userId,
        language,
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  async get(userId: string, id: string, query: unknown): Promise<ExperienceResponse> {
    validateExperienceId(userId);
    validateExperienceId(id);
    const user = await this.repository.findUser(userId);
    if (!user || user.deletedAt) throw userNotFound();

    const existing = await this.repository.findById(id);
    if (!existing || existing.userId !== userId) throw experienceNotFound();

    const languages = await this.repository.findLanguages();
    const validation = validateLanguageQuery(
      query,
      languages.map((language) => language.name),
    );
    if ("error" in validation) throw validation.error;

    const language = toLanguage(languages, validation.value);
    const experience = await this.repository.findReadOne(userId, id, language.id);
    if (!experience) throw experienceNotFound();

    return toResponse(experience, language);
  }
}
