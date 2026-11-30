import { API_URL } from "../environment";
import type { Language, Tag } from "../types";
import { authorizedFetch, NETWORK_MESSAGE, readError } from "./profileApi";

export type TagResult =
  | { ok: true; tag: Tag }
  | { ok: false; code: string; message: string };

export type TagDeleteResult =
  | { ok: true }
  | { ok: false; code: string; message: string };

export type TagReorderResult =
  | { ok: true }
  | { ok: false; code: string; message: string };

const endpoint = (path: string, language: Language) =>
  `${API_URL}/portfolio/tags${path}?language=${language.toLowerCase()}`;

export const createTag = async (
  form: FormData,
  language: Language,
): Promise<TagResult> => {
  try {
    const response = await authorizedFetch(
      endpoint("", language),
      { method: "POST", credentials: "include", body: form },
      language,
    );
    if (!response.ok) return await readError(response, language);
    return { ok: true, tag: (await response.json()) as Tag };
  } catch (error) {
    console.error("!!! Error creating tag :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const updateTag = async (
  id: string,
  form: FormData,
  language: Language,
): Promise<TagResult> => {
  try {
    const response = await authorizedFetch(
      endpoint(`/${id}`, language),
      { method: "PUT", credentials: "include", body: form },
      language,
    );
    if (!response.ok) return await readError(response, language);
    return { ok: true, tag: (await response.json()) as Tag };
  } catch (error) {
    console.error("!!! Error updating tag :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const deleteTag = async (
  id: string,
  language: Language,
): Promise<TagDeleteResult> => {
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
    console.error("!!! Error deleting tag :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const reorderTags = async (
  ids: string[],
  language: Language,
): Promise<TagReorderResult> => {
  try {
    const response = await authorizedFetch(
      endpoint("/order", language),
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
    console.error("!!! Error reordering tags :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};
