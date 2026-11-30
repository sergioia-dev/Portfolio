import { createContext, useContext } from "react";
import type { ProfileVoidResult } from "../profile/profileApi";
import type { AuthResult } from "./authApi";

export interface AuthContextValue {
  authenticated: boolean;
  username: string | null;
  permissions: string[];
  can: (permission: string) => boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (
    username: string,
    email: string,
    password: string,
  ) => Promise<AuthResult>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<ProfileVoidResult>;
  refreshIdentity: () => void;
}

const unavailable = async (): Promise<AuthResult> => ({
  ok: false,
  code: "AUTH_UNAVAILABLE",
  message: "",
});

export const AuthContext = createContext<AuthContextValue | null>(null);

const fallback: AuthContextValue = {
  authenticated: false,
  username: null,
  permissions: [],
  can: () => false,
  login: unavailable,
  register: unavailable,
  logout: async () => {},
  deleteAccount: async () => ({
    ok: false,
    code: "AUTH_UNAVAILABLE",
    message: "",
  }),
  refreshIdentity: () => {},
};

export const useAuth = (): AuthContextValue => useContext(AuthContext) ?? fallback;
