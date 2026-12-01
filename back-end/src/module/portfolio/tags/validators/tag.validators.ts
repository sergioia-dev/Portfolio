import {
  invalidField,
  invalidId,
  invalidImage,
  invalidName,
  invalidQueryParam,
  missingField,
  type TagError,
} from "../errors/tag.errors";

type Validation<T> = { value: T } | { error: TagError };

const MAX_NAME_LENGTH = 50;
const MAX_IMAGE_BYTES = 256 * 1024;
const MAX_URL_LENGTH = 2048;
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;
const DEFAULT_PAGE = 1;
const MAX_ORDER_IDS = 200;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function hasControlCharacter(value: string): boolean {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function validateTagName(value: unknown): Validation<string> {
  const record = readRecord(value);
  if (record == null || !("name" in record) || record.name == null) {
    return { error: missingField("name") };
  }
  if (typeof record.name !== "string") {
    return { error: invalidName() };
  }
  const name = record.name.trim();
  if (name.length === 0 || name.length > MAX_NAME_LENGTH || hasControlCharacter(name)) {
    return { error: invalidName() };
  }
  return { value: name };
}

function validateFilterable(value: unknown, required = false): Validation<boolean> {
  const record = readRecord(value);
  if (record == null || record.filterable == null) {
    return required ? { error: missingField("filterable") } : { value: true };
  }
  if (record.filterable !== "true" && record.filterable !== "false") {
    return { error: invalidField("filterable") };
  }
  return { value: record.filterable === "true" };
}

function validateRemoveImage(value: unknown): Validation<boolean> {
  const record = readRecord(value);
  if (record == null || record.remove_image == null) {
    return { value: false };
  }
  if (record.remove_image !== "true" && record.remove_image !== "false") {
    return { error: invalidField("remove_image") };
  }
  return { value: record.remove_image === "true" };
}

function validateOrder(value: unknown): Validation<number | null> {
  const record = readRecord(value);
  if (record == null || record.order == null) {
    return { value: null };
  }
  const raw = record.order;
  const parsed =
    typeof raw === "number"
      ? raw
      : typeof raw === "string" && /^\d+$/.test(raw)
        ? Number(raw)
        : Number.NaN;
  if (!Number.isInteger(parsed) || parsed < 1) {
    return { error: invalidField("order") };
  }
  return { value: parsed };
}

function validateOrderIds(value: unknown): Validation<string[]> {
  const record = readRecord(value);
  const ids = record?.ids;
  if (ids === undefined || ids === null) {
    return { error: missingField("ids") };
  }
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_ORDER_IDS) {
    return { error: invalidField("ids") };
  }
  if (
    ids.some((id) => typeof id !== "string" || !UUID_PATTERN.test(id)) ||
    new Set(ids).size !== ids.length
  ) {
    return { error: invalidField("ids") };
  }
  return { value: ids };
}

function validateTagId(value: unknown, kind = "tag"): Validation<string> {
  return typeof value === "string" && UUID_PATTERN.test(value)
    ? { value }
    : { error: invalidId(kind) };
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

type ListQuery = {
  filterable: boolean | null;
  image: boolean | null;
  docs: boolean | null;
  limit: number;
  page: number;
};

function isAbsoluteUrl(value: string): boolean {
  try {
    return new URL(value).hostname !== "";
  } catch {
    return false;
  }
}

function validateDocsUrl(value: unknown): Validation<string | null> {
  const record = readRecord(value);
  if (record == null || record.docs_url == null) {
    return { value: null };
  }
  if (typeof record.docs_url !== "string") {
    return { error: invalidField("docs_url") };
  }
  const docsUrl = record.docs_url.trim();
  if (docsUrl.length === 0) {
    return { value: null };
  }
  if (docsUrl.length > MAX_URL_LENGTH || !isAbsoluteUrl(docsUrl)) {
    return { error: invalidField("docs_url") };
  }
  return { value: docsUrl };
}

function readSwitch(value: unknown): boolean | null | undefined {
  if (value === undefined || value === "false") {
    return null;
  }
  return value === "true" ? true : undefined;
}

function validateListQuery(value: unknown): Validation<ListQuery> {
  const record = readRecord(value) ?? {};
  const limit = readPositiveInteger(record.limit, DEFAULT_LIMIT, MAX_LIMIT);
  const page = readPositiveInteger(record.page, DEFAULT_PAGE);
  if (limit == null || page == null) {
    return { error: invalidQueryParam() };
  }
  const filterable = readSwitch(record.filterable);
  const image = readSwitch(record.image);
  const docs = readSwitch(record.docs);
  if (filterable === undefined || image === undefined || docs === undefined) {
    return { error: invalidQueryParam() };
  }
  return { value: { filterable, image, docs, limit, page } };
}

function isSvg(data: Buffer): boolean {
  const content = data
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .trimStart();
  return content.startsWith("<svg") || (content.startsWith("<?xml") && content.includes("<svg"));
}

function validateImage(data: Buffer | undefined): Validation<Buffer | null> {
  if (data === undefined) {
    return { value: null };
  }
  if (data.length === 0 || data.length > MAX_IMAGE_BYTES || !isSvg(data)) {
    return { error: invalidImage() };
  }
  return { value: data };
}

export {
  isSvg,
  validateDocsUrl,
  validateFilterable,
  validateImage,
  validateListQuery,
  validateOrder,
  validateOrderIds,
  validateRemoveImage,
  validateTagId,
  validateTagName,
};
