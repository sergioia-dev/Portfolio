import { API_URL } from "../environment";
import type { Language } from "../types";

export type AuthResult = { ok: true } | { ok: false; code: string; message: string };

const NETWORK_MESSAGE: Record<Language, string> = {
  ES: "No se pudo conectar con el servidor.",
  EN: "Could not reach the server.",
};

const request = async (
  path: string,
  body: Record<string, string>,
  language: Language,
): Promise<AuthResult> => {
  try {
    const response = await fetch(
      `${API_URL}/auth/${path}?language=${language.toLowerCase()}`,
      {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );

    if (response.ok) return { ok: true };

    const data = (await response.json()) as { code?: string; message?: string };

    return {
      ok: false,
      code: data.code ?? "UNKNOWN",
      message: data.message ?? NETWORK_MESSAGE[language],
    };
  } catch (error) {
    console.error("!!! Error on auth request :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const login = (email: string, password: string, language: Language) =>
  request("login", { email, password }, language);

export const register = (
  username: string,
  email: string,
  password: string,
  language: Language,
) => request("register", { username, email, password }, language);

export const logout = (language: Language) => request("logout", {}, language);

export const AUTH_EXPIRED_EVENT = "auth:expired";

export const refreshSession = async (language: Language) => {
  const result = await request("refresh", {}, language);
  if (!result.ok) window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  return result;
};
