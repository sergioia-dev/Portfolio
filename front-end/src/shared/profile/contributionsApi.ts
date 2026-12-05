import { API_URL } from "../environment";
import type { Language } from "../types";
import { authorizedFetch, NETWORK_MESSAGE, readError } from "./profileApi";

export interface ContributionTranslation {
  language: Language;
  title: string;
  description: string;
}

export interface Contribution {
  id: string;
  project_url: string | null;
  pull_request_url: string | null;
  translation: ContributionTranslation;
}

export interface ContributionTranslationInput {
  language: Language;
  title: string;
  description: string;
}

export interface ContributionPayload {
  project_url: string | null;
  pull_request_url: string | null;
  translations: ContributionTranslationInput[];
}

export type ContributionListResult =
  | { ok: true; contributions: Contribution[] }
  | { ok: false; code: string; message: string };

export type ContributionWriteResult =
  | { ok: true; id: string }
  | { ok: false; code: string; message: string };

export type ContributionDeleteResult =
  | { ok: true }
  | { ok: false; code: string; message: string };

const endpoint = (path: string, language: Language) =>
  `${API_URL}/portfolio/contributions${path}?language=${language.toLowerCase()}`;

const isContribution = (value: unknown): value is Contribution => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<Contribution>;
  return (
    typeof item.id === "string" &&
    typeof item.translation === "object" &&
    item.translation !== null &&
    typeof item.translation.title === "string"
  );
};

export const fetchContributions = async (
  userId: string,
  language: Language,
): Promise<ContributionListResult> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/contributions?language=${language.toLowerCase()}&limit=100&sort=title_asc`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (!response.ok) return await readError(response, language);

    const body = (await response.json()) as { items?: unknown };
    const contributions = Array.isArray(body.items)
      ? body.items.filter(isContribution)
      : [];
    return { ok: true, contributions };
  } catch (error) {
    console.error("!!! Error fetching contributions :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const fetchContribution = async (
  userId: string,
  id: string,
  language: Language,
): Promise<Contribution | null> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/contributions/${id}?language=${language.toLowerCase()}`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (!response.ok) return null;
    const item: unknown = await response.json();
    return isContribution(item) ? item : null;
  } catch (error) {
    console.error("!!! Error fetching contribution :\n", error);
    return null;
  }
};

const write = async (
  url: string,
  method: string,
  payload: ContributionPayload,
  language: Language,
): Promise<ContributionWriteResult> => {
  try {
    const response = await authorizedFetch(
      url,
      {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      language,
    );

    if (!response.ok) return await readError(response, language);
    const body = (await response.json()) as { id?: string };
    if (typeof body.id !== "string") {
      return { ok: false, code: "UNKNOWN", message: NETWORK_MESSAGE[language] };
    }
    return { ok: true, id: body.id };
  } catch (error) {
    console.error("!!! Error saving contribution :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const createContribution = (
  payload: ContributionPayload,
  language: Language,
): Promise<ContributionWriteResult> =>
  write(endpoint("", language), "POST", payload, language);

export const updateContribution = (
  id: string,
  payload: ContributionPayload,
  language: Language,
): Promise<ContributionWriteResult> =>
  write(endpoint(`/${id}`, language), "PUT", payload, language);

export const deleteContribution = async (
  id: string,
  language: Language,
): Promise<ContributionDeleteResult> => {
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
    console.error("!!! Error deleting contribution :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};
