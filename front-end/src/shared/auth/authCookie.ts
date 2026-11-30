export const PERMISSIONS_COOKIE = "permissions";
export const USERNAME_COOKIE = "username";

const readCookie = (name: string): string | null => {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const entry = document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
};

export function readUsername(): string | null {
  return readCookie(USERNAME_COOKIE) || null;
}

export function readPermissions(): string[] | null {
  const entry = readCookie(PERMISSIONS_COOKIE);
  if (entry === null) return null;
  return entry ? entry.split(",") : [];
}

export function clearIdentityCookies(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${PERMISSIONS_COOKIE}=; Max-Age=0; path=/`;
  document.cookie = `${USERNAME_COOKIE}=; Max-Age=0; path=/`;
}
