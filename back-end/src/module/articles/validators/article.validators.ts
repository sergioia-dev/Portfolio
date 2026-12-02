import {
  type ArticleError,
  duplicateLanguage,
  invalidDescription,
  invalidField,
  invalidId,
  invalidImage,
  invalidQueryParam,
  invalidTitle,
  invalidUserId,
  languageNotFound,
  missingField,
  translationsRequired,
} from "../errors/article.errors";

export interface TranslationInput {
  language: string;
  title: string;
  description: string;
  rawMarkdown: string;
}

export interface ArticleInput {
  tagIds: string[];
  translations: TranslationInput[];
  parentId: string | null | undefined;
}

export type SortOption = "updated_at_desc" | "updated_at_asc" | "title_asc";

export interface ListFilter {
  language: string;
  tagIds: string[];
  match: string | null;
  includeChildren: boolean;
}

export interface ListPaging {
  limit: number;
  page: number;
  sort: SortOption;
}

type Validation<T> = { value: T } | { error: ArticleError };

const TITLE_MAX_LENGTH = 100;
const DESCRIPTION_MAX_LENGTH = 500;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DEFAULT_PAGE = 1;
const DEFAULT_SORT: SortOption = "updated_at_desc";
const SORT_OPTIONS: SortOption[] = ["updated_at_desc", "updated_at_asc", "title_asc"];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_LIST_TAGS = 20;
const MATCH_MAX_LENGTH = 100;
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const MULTIPART_JSON_FIELDS = ["translations", "tag_ids"];

const readRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const readString = (record: Record<string, unknown> | null, field: string): string | null => {
  const value = record?.[field];
  return typeof value === "string" ? value : null;
};

const readInteger = (value: unknown, min: number, max: number): number | null => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return parsed >= min && parsed <= max ? parsed : null;
};

const normalizeLanguage = (value: string): string => value.trim().toUpperCase();

const matchLanguage = (value: string, languageNames: string[]): string | null =>
  languageNames.find((name) => normalizeLanguage(name) === normalizeLanguage(value)) ?? null;

const isAbsentOrEmpty = (value: unknown): boolean =>
  value === undefined || value === null || value === "";

export const isArticleId = (value: string): boolean => UUID_PATTERN.test(value);

export type ImageFormat = { extension: string; contentType: string };

export const detectImageFormat = (data: Buffer): ImageFormat | null => {
  const isJpeg = data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  const isPng =
    data.length >= 8 &&
    data[0] === 0x89 &&
    data[1] === 0x50 &&
    data[2] === 0x4e &&
    data[3] === 0x47;
  const isWebp =
    data.length >= 12 &&
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WEBP";
  if (isJpeg) return { extension: "jpg", contentType: "image/jpeg" };
  if (isPng) return { extension: "png", contentType: "image/png" };
  if (isWebp) return { extension: "webp", contentType: "image/webp" };
  return null;
};

export const validateImage = (data: Buffer | undefined): Validation<Buffer | null> => {
  if (data === undefined) return { value: null };
  if (data.length === 0 || data.length > IMAGE_MAX_BYTES || detectImageFormat(data) === null) {
    return { error: invalidImage() };
  }
  return { value: data };
};

export const parseMultipartFields = (body: unknown): Validation<Record<string, unknown>> => {
  const record = readRecord(body);
  if (record === null) return { error: invalidField("body") };

  const parsed: Record<string, unknown> = {};
  for (const field of MULTIPART_JSON_FIELDS) {
    const value = record[field];
    if (value === undefined) continue;
    if (typeof value !== "string") {
      parsed[field] = value;
      continue;
    }
    try {
      parsed[field] = JSON.parse(value);
    } catch {
      return { error: invalidField(field) };
    }
  }

  const parentId = record.parent_id;
  if (parentId !== undefined) parsed.parent_id = parentId;
  return { value: parsed };
};

export const validateArticleId = (id: string): void => {
  if (!isArticleId(id)) throw invalidId();
};

export const validateUserId = (id: string): void => {
  if (!isArticleId(id)) throw invalidUserId();
};

export const validateArticleBody = (
  body: unknown,
  languageNames: string[],
): Validation<ArticleInput> => {
  const record = readRecord(body);
  const translations = record?.translations;
  if (!Array.isArray(translations) || translations.length === 0) {
    return { error: translationsRequired() };
  }

  const entries = translations.map((entry) => readRecord(entry));
  if (entries.some((entry) => entry === null)) return { error: invalidField("translations") };
  const fields = entries as Record<string, unknown>[];

  const languages = fields
    .map((entry) => readString(entry, "language"))
    .filter((language): language is string => language !== null && language.trim() !== "");
  if (languages.some((language) => matchLanguage(language, languageNames) === null)) {
    return { error: languageNotFound() };
  }
  if (new Set(languages.map(normalizeLanguage)).size !== languages.length) {
    return { error: duplicateLanguage() };
  }

  for (const entry of fields) {
    if (
      isAbsentOrEmpty(entry.language) ||
      isAbsentOrEmpty(entry.title) ||
      isAbsentOrEmpty(entry.description) ||
      isAbsentOrEmpty(entry.raw_markdown)
    ) {
      return { error: missingField() };
    }
  }

  const tagIds = record?.tag_ids;
  if (
    tagIds !== undefined &&
    (!Array.isArray(tagIds) || tagIds.some((tagId) => typeof tagId !== "string"))
  ) {
    return { error: invalidField("tag_ids") };
  }
  for (const entry of fields) {
    if (
      typeof entry.language !== "string" ||
      typeof entry.title !== "string" ||
      typeof entry.description !== "string" ||
      typeof entry.raw_markdown !== "string"
    ) {
      return { error: invalidField("translations") };
    }
  }

  const uniqueTagIds = [...new Set((tagIds ?? []) as string[])];
  if (uniqueTagIds.some((tagId) => !UUID_PATTERN.test(tagId))) return { error: invalidId() };

  const rawParentId = record?.parent_id;
  if (rawParentId !== undefined && typeof rawParentId !== "string") {
    return { error: invalidField("parent_id") };
  }
  const trimmedParentId = rawParentId?.trim() ?? "";
  if (trimmedParentId !== "" && !UUID_PATTERN.test(trimmedParentId)) {
    return { error: invalidField("parent_id") };
  }
  const parentId =
    rawParentId === undefined ? undefined : trimmedParentId === "" ? null : trimmedParentId;

  return {
    value: {
      tagIds: uniqueTagIds,
      parentId,
      translations: fields.map((entry) => ({
        language: normalizeLanguage(entry.language as string),
        title: entry.title as string,
        description: entry.description as string,
        rawMarkdown: entry.raw_markdown as string,
      })),
    },
  };
};

export const validateArticleContent = (input: ArticleInput): void => {
  if (
    input.translations.some(
      (translation) =>
        translation.title.trim() === "" || translation.title.length > TITLE_MAX_LENGTH,
    )
  ) {
    throw invalidTitle();
  }
  if (
    input.translations.some(
      (translation) =>
        translation.description.trim() === "" ||
        translation.description.length > DESCRIPTION_MAX_LENGTH,
    )
  ) {
    throw invalidDescription();
  }
};

export const validateListFilter = (
  query: unknown,
  languageNames: string[],
): Validation<ListFilter> => {
  const record = readRecord(query);
  const language = readString(record, "language");
  if (language === null || language.trim() === "") return { error: missingField() };
  const matched = matchLanguage(language, languageNames);
  if (matched === null) return { error: languageNotFound() };

  const rawTagIds = record?.tag_id;
  const tagIdList =
    rawTagIds === undefined ? [] : Array.isArray(rawTagIds) ? rawTagIds : [rawTagIds];
  if (tagIdList.length > MAX_LIST_TAGS) return { error: invalidQueryParam() };
  if (tagIdList.some((value) => typeof value !== "string" || !UUID_PATTERN.test(value))) {
    return { error: invalidId() };
  }
  const tagIds = [...new Set(tagIdList as string[])];

  const includeChildren = record?.include_children === "true";

  const rawMatch = record?.match;
  if (rawMatch !== undefined && typeof rawMatch !== "string") {
    return { error: invalidQueryParam() };
  }
  const match = rawMatch?.trim() ?? "";
  if (match.length > MATCH_MAX_LENGTH) return { error: invalidQueryParam() };

  return {
    value: { language: matched, tagIds, match: match === "" ? null : match, includeChildren },
  };
};

export const validateListPaging = (query: unknown): Validation<ListPaging> => {
  const record = readRecord(query);
  const limit =
    record?.limit === undefined ? DEFAULT_LIMIT : readInteger(record.limit, 1, MAX_LIMIT);
  const page =
    record?.page === undefined
      ? DEFAULT_PAGE
      : readInteger(record.page, 1, Number.MAX_SAFE_INTEGER);
  const sort =
    record?.sort === undefined
      ? DEFAULT_SORT
      : SORT_OPTIONS.find((option) => option === record.sort);
  if (limit === null || page === null || sort === undefined) {
    return { error: invalidQueryParam() };
  }
  return { value: { limit, page, sort } };
};

export const validateLanguageQuery = (
  query: unknown,
  languageNames: string[],
): Validation<string> => {
  const language = readString(readRecord(query), "language");
  if (language === null || language.trim() === "") return { error: missingField() };
  const matched = matchLanguage(language, languageNames);
  return matched === null ? { error: languageNotFound() } : { value: matched };
};

export const validateOnlyHtml = (query: unknown): boolean => {
  const value = readRecord(query)?.only_html;
  if (value === undefined) return false;
  if (value === "true") return true;
  if (value === "false") return false;
  throw invalidQueryParam();
};
