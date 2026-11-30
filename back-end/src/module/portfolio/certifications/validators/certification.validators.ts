import {
  type CertificationError,
  duplicateLanguage,
  invalidCertificationId,
  invalidDescription,
  invalidField,
  invalidFormat,
  invalidId,
  invalidQueryParam,
  invalidTitle,
  invalidUserId,
  missingField,
  translationsRequired,
} from "../errors/certification.errors";

type Validation<T> = { value: T } | { error: CertificationError };

export type TranslationInput = {
  language: string;
  title: string;
  description: string;
};

export type CreateCertificationParts = {
  translations: TranslationInput[];
  document: Buffer;
};

export type UpdateCertificationParts = {
  translations: TranslationInput[] | null;
  document: Buffer | null;
};

export type ListQuery = { language: string; limit: number; page: number };

const MAX_TITLE_LENGTH = 150;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_TRANSLATIONS = 10;
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DEFAULT_PAGE = 1;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function isAbsent(record: Record<string, unknown>, field: string): boolean {
  return !(field in record) || record[field] == null;
}

function isBlank(value: unknown): boolean {
  return typeof value === "string" && value.trim().length === 0;
}

function isPdf(data: Buffer): boolean {
  return data.subarray(0, 4).toString("latin1") === "%PDF";
}

function hasInvalidDocument(document: Buffer): boolean {
  return document.length > MAX_DOCUMENT_BYTES || !isPdf(document);
}

function readEntries(value: unknown): Record<string, unknown>[] | CertificationError {
  if (Array.isArray(value)) {
    return value.map((entry) => readRecord(entry)).filter((entry) => entry !== null);
  }
  if (value === undefined || value === null) {
    return [];
  }
  if (typeof value !== "string") {
    return invalidField("translations");
  }
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return invalidField("translations");
    }
    return parsed.map((entry) => readRecord(entry)).filter((entry) => entry !== null);
  } catch {
    return invalidField("translations");
  }
}

function validateTranslations(value: unknown): Validation<TranslationInput[]> {
  const entries = readEntries(value);
  if (entries instanceof Error) {
    return { error: entries };
  }
  if (entries.length === 0) {
    return { error: translationsRequired() };
  }
  if (entries.length > MAX_TRANSLATIONS) {
    return { error: invalidField("translations") };
  }
  const translations: TranslationInput[] = [];
  const languages = new Set<string>();
  for (const entry of entries) {
    if (
      isAbsent(entry, "language") ||
      typeof entry.language !== "string" ||
      entry.language.trim().length === 0
    ) {
      return { error: missingField("language") };
    }
    const language = entry.language.trim().toUpperCase();
    if (languages.has(language)) {
      return { error: duplicateLanguage() };
    }
    languages.add(language);
    if (isAbsent(entry, "title") || isBlank(entry.title)) {
      return { error: missingField("title") };
    }
    if (isAbsent(entry, "description") || isBlank(entry.description)) {
      return { error: missingField("description") };
    }
    if (typeof entry.title !== "string" || typeof entry.description !== "string") {
      return { error: invalidField("title") };
    }
    const title = entry.title.trim();
    if (title.length > MAX_TITLE_LENGTH) {
      return { error: invalidTitle() };
    }
    const description = entry.description.trim();
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      return { error: invalidDescription() };
    }
    translations.push({ language, title, description });
  }
  return { value: translations };
}

function validateCreateParts(
  body: unknown,
  document: Buffer | undefined,
): Validation<CreateCertificationParts> {
  const record = readRecord(body) ?? {};
  const translations = validateTranslations(record.translations);
  if ("error" in translations) {
    return translations;
  }
  if (document == null || document.length === 0) {
    return { error: missingField("document") };
  }
  if (hasInvalidDocument(document)) {
    return { error: invalidFormat() };
  }
  return { value: { translations: translations.value, document } };
}

function validateUpdateParts(
  body: unknown,
  document: Buffer | undefined,
): Validation<UpdateCertificationParts> {
  const record = readRecord(body) ?? {};
  const hasTranslations = !isAbsent(record, "translations");
  const hasDocument = document != null && document.length > 0;
  if (!hasTranslations && !hasDocument) {
    return { error: missingField("translations or document") };
  }
  let translations: TranslationInput[] | null = null;
  if (hasTranslations) {
    const validated = validateTranslations(record.translations);
    if ("error" in validated) {
      return validated;
    }
    translations = validated.value;
  }
  if (hasDocument && hasInvalidDocument(document as Buffer)) {
    return { error: invalidFormat() };
  }
  return { value: { translations, document: hasDocument ? (document as Buffer) : null } };
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function validateCertificationId(value: unknown): Validation<string> {
  return isUuid(value) ? { value } : { error: invalidId() };
}

function validateUserId(value: unknown): Validation<string> {
  return isUuid(value) ? { value } : { error: invalidUserId() };
}

function validatePublicCertificationId(value: unknown): Validation<string> {
  return isUuid(value) ? { value } : { error: invalidCertificationId() };
}

function readLanguage(value: unknown): Validation<string> {
  if (isAbsent(readRecord(value) ?? {}, "language") || isBlank(value)) {
    return { error: missingField("language") };
  }
  const record = readRecord(value) ?? {};
  if (typeof record.language !== "string") {
    return { error: invalidField("language") };
  }
  return { value: record.language.trim().toUpperCase() };
}

function readPositiveInteger(value: unknown, fallback: number, maximum?: number): number | null {
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number(value);
  if (parsed < 1 || (maximum !== undefined && parsed > maximum)) {
    return null;
  }
  return parsed;
}

function validateListQuery(value: unknown): Validation<ListQuery> {
  const language = readLanguage(value);
  if ("error" in language) {
    return language;
  }
  const record = readRecord(value) ?? {};
  const limit = readPositiveInteger(record.limit, DEFAULT_LIMIT, MAX_LIMIT);
  const page = readPositiveInteger(record.page, DEFAULT_PAGE);
  if (limit == null || page == null) {
    return { error: invalidQueryParam() };
  }
  return { value: { language: language.value, limit, page } };
}

function validateLanguageQuery(value: unknown): Validation<string> {
  return readLanguage(value);
}

export {
  validateCertificationId,
  validateCreateParts,
  validateLanguageQuery,
  validateListQuery,
  validatePublicCertificationId,
  validateUpdateParts,
  validateUserId,
};
