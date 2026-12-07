import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import * as authApi from "./authApi";
import * as profileApi from "../profile/profileApi";
import {
  clearIdentityCookies,
  readPermissions,
  readUsername,
} from "./authCookie";
import { AuthContext } from "./authContext";
import type { AuthContextValue } from "./authContext";
import type { Language } from "../types";

interface AuthProviderProps {
  language: Language;
  children: ReactNode;
}

export function AuthProvider({ language, children }: AuthProviderProps) {
  const [permissions, setPermissions] = useState<string[] | null>(readPermissions);
  const [username, setUsername] = useState<string | null>(readUsername);
  const authenticated = permissions !== null;

  useEffect(() => {
    const expire = () => {
      clearIdentityCookies();
      setPermissions(null);
      setUsername(null);
    };

    window.addEventListener(authApi.AUTH_EXPIRED_EVENT, expire);
    return () => window.removeEventListener(authApi.AUTH_EXPIRED_EVENT, expire);
  }, []);

  const refreshIdentity = useCallback(() => {
    setPermissions(readPermissions());
    setUsername(readUsername());
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await authApi.login(email, password, language);
      if (result.ok) refreshIdentity();
      return result;
    },
    [language, refreshIdentity],
  );

  const register = useCallback(
    (username: string, email: string, password: string) =>
      authApi.register(username, email, password, language),
    [language],
  );

  const deleteAccount = useCallback(async () => {
    const result = await profileApi.deleteAccount(language);
    if (result.ok) {
      clearIdentityCookies();
      setPermissions(null);
      setUsername(null);
    }
    return result;
  }, [language]);

  const logout = useCallback(async () => {
    await authApi.logout(language);
    setPermissions(null);
    setUsername(null);
  }, [language]);

  const can = useCallback(
    (permission: string) => permissions?.includes(permission) ?? false,
    [permissions],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      authenticated,
      username,
      permissions: permissions ?? [],
      can,
      login,
      register,
      logout,
      deleteAccount,
      refreshIdentity,
    }),
    [
      authenticated,
      username,
      permissions,
      can,
      login,
      register,
      logout,
      deleteAccount,
      refreshIdentity,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
