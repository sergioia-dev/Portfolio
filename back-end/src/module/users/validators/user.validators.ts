import {
  invalidEmail,
  invalidField,
  invalidFormat,
  invalidImage,
  invalidName,
  invalidPassword,
  invalidUrl,
  invalidUsername,
  type UserError,
} from "../errors/user.errors";

export interface InformationInput {
  fullName?: string | null;
  phone?: string | null;
  country?: string | null;
  githubUrl?: string | null;
  gitlabUrl?: string | null;
  linkedinUrl?: string | null;
  dailyDevUrl?: string | null;
  businessEmail?: string | null;
}

export interface UpdateMeInput {
  username?: string;
  email?: string;
  password?: string;
  information?: InformationInput;
}

export interface ValidatedImage {
  buffer: Buffer;
  extension: "jpg" | "png" | "webp";
  contentType: "image/jpeg" | "image/png" | "image/webp";
}

type Validation<T> = { value: T } | { error: UserError };

const USERNAME_PATTERN = /^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_SPECIAL_PATTERN = /[@!&_-]/;
const CONTROL_CHARACTER_PATTERN = /[\p{Cc}]/u;
const PHONE_PATTERN = /^\+?[0-9]{6,17}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const USERNAME_MAX_LENGTH = 39;
const FULL_NAME_MAX_LENGTH = 255;
const COUNTRY_MAX_LENGTH = 50;
const PHONE_MAX_LENGTH = 17;
const EMAIL_MAX_LENGTH = 320;
const URL_MAX_LENGTH = 2048;
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const readRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const isValidPassword = (value: string): boolean =>
  value.length >= 8 &&
  /[A-Z]/.test(value) &&
  /[a-z]/.test(value) &&
  /[0-9]/.test(value) &&
  PASSWORD_SPECIAL_PATTERN.test(value);

const isAbsoluteUrl = (value: string): boolean => {
  try {
    return new URL(value).hostname !== "";
  } catch {
    return false;
  }
};

const isJpeg = (data: Buffer): boolean =>
  data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const isPng = (data: Buffer): boolean =>
  data.length >= PNG_SIGNATURE.length &&
  data.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE);

const isWebp = (data: Buffer): boolean =>
  data.length >= 12 &&
  data.toString("ascii", 0, 4) === "RIFF" &&
  data.toString("ascii", 8, 12) === "WEBP";

const readInformation = (record: Record<string, unknown>): InformationInput | UserError => {
  const fields: InformationInput = {};
  const names: [keyof InformationInput, string][] = [
    ["fullName", "full_name"],
    ["phone", "phone"],
    ["country", "country"],
    ["githubUrl", "github_url"],
    ["gitlabUrl", "gitlab_url"],
    ["linkedinUrl", "linkedin_url"],
    ["dailyDevUrl", "daily_dev_url"],
    ["businessEmail", "business_email"],
  ];

  for (const [key, name] of names) {
    const field = record[name];
    if (field === undefined) continue;
    if (field !== null && typeof field !== "string") return invalidField(name);
    fields[key] = field === "" ? null : field;
  }

  if (typeof fields.fullName === "string" && fields.fullName.length > FULL_NAME_MAX_LENGTH) {
    return invalidField("full_name");
  }
  if (typeof fields.country === "string") {
    if (fields.country.length > COUNTRY_MAX_LENGTH) return invalidField("country");
    if (fields.country.trim() === "") return invalidField("country");
  }

  return fields;
};

const readRemoveImage = (record: Record<string, unknown>): UserError | null => {
  if (record.remove_image === undefined) return null;
  if (record.remove_image !== "true" && record.remove_image !== "false") {
    return invalidField("remove_image");
  }
  return null;
};

export const isValidUserId = (value: string): boolean => UUID_PATTERN.test(value);

export const validateImage = (data: Buffer | undefined): Validation<ValidatedImage | null> => {
  if (data === undefined) return { value: null };
  if (data.length === 0 || data.length > IMAGE_MAX_BYTES) return { error: invalidImage() };
  if (isJpeg(data)) return { value: { buffer: data, extension: "jpg", contentType: "image/jpeg" } };
  if (isPng(data)) return { value: { buffer: data, extension: "png", contentType: "image/png" } };
  if (isWebp(data))
    return { value: { buffer: data, extension: "webp", contentType: "image/webp" } };
  return { error: invalidImage() };
};

export const validateUpdateMe = (body: unknown): Validation<UpdateMeInput> => {
  const record = readRecord(body);
  if (!record) return { error: invalidField("body") };

  const information = readInformation(record);
  if (information instanceof Error) return { error: information };

  if (record.username !== undefined) {
    if (
      typeof record.username !== "string" ||
      record.username.length > USERNAME_MAX_LENGTH ||
      !USERNAME_PATTERN.test(record.username)
    ) {
      return { error: invalidUsername() };
    }
  }

  if (record.email !== undefined) {
    if (
      typeof record.email !== "string" ||
      record.email.length > EMAIL_MAX_LENGTH ||
      !EMAIL_PATTERN.test(record.email)
    ) {
      return { error: invalidEmail() };
    }
  }

  if (
    typeof information.businessEmail === "string" &&
    (information.businessEmail.length > EMAIL_MAX_LENGTH ||
      !EMAIL_PATTERN.test(information.businessEmail))
  ) {
    return { error: invalidEmail() };
  }

  if (record.password !== undefined) {
    if (typeof record.password !== "string" || !isValidPassword(record.password)) {
      return { error: invalidPassword() };
    }
  }

  if (
    typeof information.fullName === "string" &&
    (information.fullName.trim() === "" || CONTROL_CHARACTER_PATTERN.test(information.fullName))
  ) {
    return { error: invalidName() };
  }

  if (
    typeof information.phone === "string" &&
    (information.phone.length > PHONE_MAX_LENGTH || !PHONE_PATTERN.test(information.phone))
  ) {
    return { error: invalidFormat() };
  }

  const urls = [
    information.githubUrl,
    information.gitlabUrl,
    information.linkedinUrl,
    information.dailyDevUrl,
  ];
  for (const url of urls) {
    if (typeof url !== "string") continue;
    if (url.length > URL_MAX_LENGTH || !isAbsoluteUrl(url)) return { error: invalidUrl() };
  }

  const removeImageError = readRemoveImage(record);
  if (removeImageError) return { error: removeImageError };

  const value: UpdateMeInput = {};
  if (typeof record.username === "string") value.username = record.username;
  if (typeof record.email === "string") value.email = record.email;
  if (typeof record.password === "string") value.password = record.password;
  if (Object.keys(information).length > 0) value.information = information;

  return { value };
};
