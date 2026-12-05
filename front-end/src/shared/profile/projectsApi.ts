import { API_URL } from "../environment";
import type { Language } from "../types";
import { authorizedFetch, NETWORK_MESSAGE, readError } from "./profileApi";

export interface ProjectTag {
  id: string;
  name: string;
}

export interface ProjectTranslation {
  language: Language;
  title: string;
  description: string;
}

export interface Project {
  id: string;
  repository_url: string;
  website_url: string | null;
  tags: ProjectTag[];
  translation: ProjectTranslation;
  order: number;
}

export interface ProjectTranslationInput {
  language: Language;
  title: string;
  description: string;
}

export interface ProjectPayload {
  repository_url: string;
  website_url: string | null;
  tag_ids: string[];
  translations: ProjectTranslationInput[];
}

export type ProjectListResult =
  | { ok: true; projects: Project[] }
  | { ok: false; code: string; message: string };

export type ProjectWriteResult =
  | { ok: true; id: string }
  | { ok: false; code: string; message: string };

export type ProjectActionResult =
  | { ok: true }
  | { ok: false; code: string; message: string };

const endpoint = (path: string, language: Language) =>
  `${API_URL}/portfolio/projects${path}?language=${language.toLowerCase()}`;

const isProject = (value: unknown): value is Project => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<Project>;
  return (
    typeof item.id === "string" &&
    typeof item.repository_url === "string" &&
    typeof item.translation === "object" &&
    item.translation !== null &&
    typeof item.translation.title === "string"
  );
};

export const fetchProjects = async (
  userId: string,
  language: Language,
): Promise<ProjectListResult> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/projects?language=${language.toLowerCase()}&limit=100&sort=order_asc`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (!response.ok) return await readError(response, language);

    const body = (await response.json()) as { items?: unknown };
    const projects = Array.isArray(body.items) ? body.items.filter(isProject) : [];
    return { ok: true, projects };
  } catch (error) {
    console.error("!!! Error fetching projects :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const fetchProject = async (
  userId: string,
  id: string,
  language: Language,
): Promise<Project | null> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/projects/${id}?language=${language.toLowerCase()}`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (!response.ok) return null;
    const item: unknown = await response.json();
    return isProject(item) ? item : null;
  } catch (error) {
    console.error("!!! Error fetching project :\n", error);
    return null;
  }
};

const write = async (
  url: string,
  method: string,
  payload: ProjectPayload,
  language: Language,
): Promise<ProjectWriteResult> => {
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
    console.error("!!! Error saving project :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const createProject = (
  payload: ProjectPayload,
  language: Language,
): Promise<ProjectWriteResult> => write(endpoint("", language), "POST", payload, language);

export const updateProject = (
  id: string,
  payload: ProjectPayload,
  language: Language,
): Promise<ProjectWriteResult> =>
  write(endpoint(`/${id}`, language), "PUT", payload, language);

export const deleteProject = async (
  id: string,
  language: Language,
): Promise<ProjectActionResult> => {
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
    console.error("!!! Error deleting project :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const reorderProjects = async (
  ids: string[],
  language: Language,
): Promise<ProjectActionResult> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/portfolio/projects/order?language=${language.toLowerCase()}`,
      {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      },
      language,
    );

    if (!response.ok) return await readError(response, language);
    return { ok: true };
  } catch (error) {
    console.error("!!! Error reordering projects :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};
