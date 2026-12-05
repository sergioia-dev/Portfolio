import { API_URL } from "../environment";
import type { Experience, Language } from "../types";
import { authorizedFetch, NETWORK_MESSAGE, readError } from "./profileApi";

export interface ExperienceTranslationInput {
  language: Language;
  title: string;
  description: string;
}

export interface ExperiencePayload {
  website_url: string | null;
  start_date: string;
  end_date: string | null;
  translations: ExperienceTranslationInput[];
  order: number | null;
  remove_image: boolean;
  image: File | null;
  tag_ids: string[];
}

export type ExperienceListResult =
  | { ok: true; experiences: Experience[] }
  | { ok: false; code: string; message: string };

export type ExperienceWriteResult =
  | { ok: true; id: string }
  | { ok: false; code: string; message: string };

export type ExperienceDeleteResult =
  | { ok: true }
  | { ok: false; code: string; message: string };

const endpoint = (path: string, language: Language) =>
  `${API_URL}/portfolio/experiences${path}?language=${language.toLowerCase()}`;

const isExperience = (value: unknown): value is Experience => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<Experience>;
  return (
    typeof item.id === "string" &&
    typeof item.start_date === "string" &&
    typeof item.translation === "object" &&
    item.translation !== null &&
    typeof item.translation.title === "string"
  );
};

export const fetchExperiences = async (
  userId: string,
  language: Language,
): Promise<ExperienceListResult> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/experiences?language=${language.toLowerCase()}&limit=100`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (!response.ok) return await readError(response, language);

    const body = (await response.json()) as { items?: unknown };
    const experiences = Array.isArray(body.items)
      ? body.items.filter(isExperience)
      : [];
    return { ok: true, experiences };
  } catch (error) {
    console.error("!!! Error fetching experiences :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const fetchExperience = async (
  userId: string,
  id: string,
  language: Language,
): Promise<Experience | null> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/experiences/${id}?language=${language.toLowerCase()}`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (!response.ok) return null;
    const item: unknown = await response.json();
    return isExperience(item) ? item : null;
  } catch (error) {
    console.error("!!! Error fetching experience :\n", error);
    return null;
  }
};

const toFormData = (payload: ExperiencePayload): FormData => {
  const form = new FormData();
  if (payload.website_url) form.append("website_url", payload.website_url);
  form.append("start_date", payload.start_date);
  if (payload.end_date) form.append("end_date", payload.end_date);
  if (payload.order !== null) form.append("order", String(payload.order));
  if (payload.remove_image) form.append("remove_image", "true");
  if (payload.image) form.append("image", payload.image);
  form.append("translations", JSON.stringify(payload.translations));
  form.append("tag_ids", JSON.stringify(payload.tag_ids));
  return form;
};

const write = async (
  url: string,
  method: string,
  payload: ExperiencePayload,
  language: Language,
): Promise<ExperienceWriteResult> => {
  try {
    const response = await authorizedFetch(
      url,
      { method, credentials: "include", body: toFormData(payload) },
      language,
    );

    if (!response.ok) return await readError(response, language);
    const body = (await response.json()) as { id?: string };
    if (typeof body.id !== "string") {
      return { ok: false, code: "UNKNOWN", message: NETWORK_MESSAGE[language] };
    }
    return { ok: true, id: body.id };
  } catch (error) {
    console.error("!!! Error saving experience :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const createExperience = (
  payload: ExperiencePayload,
  language: Language,
): Promise<ExperienceWriteResult> =>
  write(endpoint("", language), "POST", payload, language);

export const updateExperience = (
  id: string,
  payload: ExperiencePayload,
  language: Language,
): Promise<ExperienceWriteResult> =>
  write(endpoint(`/${id}`, language), "PUT", payload, language);

export const deleteExperience = async (
  id: string,
  language: Language,
): Promise<ExperienceDeleteResult> => {
  try {
    const response = await authorizedFetch(
      endpoint(`/${id}`, language),
      { method: "DELETE", credentials: "include" },
      language,
    );

    if (response.status === 404) return { ok: true };
    if (!response.ok) return await readError(response, language);
    return { ok: true };
  } catch (error) {
    console.error("!!! Error deleting experience :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};
