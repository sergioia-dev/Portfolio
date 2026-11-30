import { API_URL } from "../environment";
import type { Language, User } from "../types";
import { refreshSession } from "../auth/authApi";
import { clearIdentityCookies } from "../auth/authCookie";

export type ProfileResult =
  | { ok: true; user: User }
  | { ok: false; code: string; message: string };

export type ProfileVoidResult = { ok: true } | { ok: false; code: string; message: string };

export const NETWORK_MESSAGE: Record<Language, string> = {
  ES: "No se pudo conectar con el servidor.",
  EN: "Could not reach the server.",
};

const endpoint = (language: Language) =>
  `${API_URL}/users/me?language=${language.toLowerCase()}`;

export const authorizedFetch = async (
  url: string,
  init: RequestInit,
  language: Language,
): Promise<Response> => {
  const response = await fetch(url, init);
  if (response.status !== 401) return response;

  const refreshed = await refreshSession(language);
  if (!refreshed.ok) {
    clearIdentityCookies();
    return response;
  }

  return fetch(url, init);
};

export const readError = async (response: Response, language: Language) => {
  try {
    const data = (await response.json()) as { code?: string; message?: string };
    return {
      ok: false as const,
      code: data.code ?? "UNKNOWN",
      message: data.message ?? NETWORK_MESSAGE[language],
    };
  } catch {
    return { ok: false as const, code: "UNKNOWN", message: NETWORK_MESSAGE[language] };
  }
};

export const fetchProfile = async (language: Language): Promise<ProfileResult> => {
  try {
    const response = await authorizedFetch(endpoint(language), { credentials: "include" }, language);
    if (!response.ok) return await readError(response, language);
    return { ok: true, user: (await response.json()) as User };
  } catch (error) {
    console.error("!!! Error fetching own profile :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const updateProfile = async (
  form: FormData,
  language: Language,
): Promise<ProfileResult> => {
  try {
    const response = await authorizedFetch(
      endpoint(language),
      {
        method: "PATCH",
        credentials: "include",
        body: form,
      },
      language,
    );
    if (!response.ok) return await readError(response, language);
    return { ok: true, user: (await response.json()) as User };
  } catch (error) {
    console.error("!!! Error updating profile :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const deleteAccount = async (language: Language): Promise<ProfileVoidResult> => {
  try {
    const response = await authorizedFetch(
      endpoint(language),
      {
        method: "DELETE",
        credentials: "include",
      },
      language,
    );
    if (!response.ok) return await readError(response, language);
    return { ok: true };
  } catch (error) {
    console.error("!!! Error deleting account :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};
