import { API_URL } from "../environment";
import type { Language } from "../types";
import { authorizedFetch, NETWORK_MESSAGE, readError } from "./profileApi";

export interface CertificationTranslation {
  language: Language;
  title: string;
  description: string;
}

export interface Certification {
  id: string;
  document_url: string;
  translation: CertificationTranslation;
}

export interface CertificationTranslationInput {
  language: Language;
  title: string;
  description: string;
}

export interface CertificationPayload {
  document: File | null;
  translations: CertificationTranslationInput[];
}

export type CertificationListResult =
  | { ok: true; certifications: Certification[] }
  | { ok: false; code: string; message: string };

export type CertificationDetailResult =
  | { ok: true; certification: Certification | null }
  | { ok: false; code: string; message: string };

export type CertificationWriteResult =
  | { ok: true; id: string }
  | { ok: false; code: string; message: string };

export type CertificationDeleteResult =
  | { ok: true }
  | { ok: false; code: string; message: string };

const isCertification = (value: unknown): value is Certification => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<Certification>;
  return (
    typeof item.id === "string" &&
    typeof item.document_url === "string" &&
    typeof item.translation === "object" &&
    item.translation !== null &&
    typeof item.translation.title === "string"
  );
};

export const fetchCertifications = async (
  userId: string,
  language: Language,
): Promise<CertificationListResult> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/certifications?language=${language.toLowerCase()}&limit=100`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (!response.ok) return await readError(response, language);

    const body = (await response.json()) as { items?: unknown };
    const certifications = Array.isArray(body.items)
      ? body.items.filter(isCertification)
      : [];
    return { ok: true, certifications };
  } catch (error) {
    console.error("!!! Error fetching certifications :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const fetchCertification = async (
  userId: string,
  id: string,
  language: Language,
): Promise<CertificationDetailResult> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/certifications/${id}?language=${language.toLowerCase()}`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (response.status === 404) return { ok: true, certification: null };
    if (!response.ok) return await readError(response, language);
    const item: unknown = await response.json();
    if (!isCertification(item)) {
      return { ok: false, code: "UNKNOWN", message: NETWORK_MESSAGE[language] };
    }
    return { ok: true, certification: item };
  } catch (error) {
    console.error("!!! Error fetching certification :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

const toFormData = (payload: CertificationPayload): FormData => {
  const form = new FormData();
  if (payload.document) form.append("document", payload.document);
  form.append("translations", JSON.stringify(payload.translations));
  return form;
};

const write = async (
  url: string,
  method: string,
  payload: CertificationPayload,
  language: Language,
): Promise<CertificationWriteResult> => {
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
    console.error("!!! Error saving certification :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const createCertification = (
  payload: CertificationPayload,
  language: Language,
): Promise<CertificationWriteResult> =>
  write(`${API_URL}/portfolio/certifications`, "POST", payload, language);

export const updateCertification = (
  id: string,
  payload: CertificationPayload,
  language: Language,
): Promise<CertificationWriteResult> =>
  write(`${API_URL}/portfolio/certifications/${id}`, "PATCH", payload, language);

export const deleteCertification = async (
  id: string,
  language: Language,
): Promise<CertificationDeleteResult> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/portfolio/certifications/${id}`,
      { method: "DELETE", credentials: "include" },
      language,
    );

    if (response.status === 404) return { ok: true };
    if (!response.ok) return await readError(response, language);
    return { ok: true };
  } catch (error) {
    console.error("!!! Error deleting certification :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};
