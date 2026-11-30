import { API_URL } from "../environment";
import { NETWORK_MESSAGE, authorizedFetch, readError } from "../profile/profileApi";
import type { Language } from "../types";

export interface AdminFunctionality {
  id: string;
  name: string;
  description: string;
}

export interface AdminRole {
  id: string;
  name: string;
  description: string;
  functionalities: AdminFunctionality[];
}

export interface AdminUserInformation {
  full_name: string;
  phone: string | null;
  country: string | null;
  github_url: string | null;
  gitlab_url: string | null;
  linkedin_url: string | null;
  business_email: string | null;
}

export interface AdminUser {
  id: string;
  username: string | null;
  email: string | null;
  provider: string;
  role: string;
  is_administrator: boolean;
  is_deleted: boolean;
  deleted_at: string | null;
  information: AdminUserInformation | null;
}

export interface AdminPageMeta {
  query: string;
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface UserSearchQuery {
  query: string;
  includeDeleted?: boolean;
  page?: number;
  limit?: number;
}

export interface UserUpdate {
  username?: string;
  email?: string;
  rol_id?: string;
}

export interface RoleInput {
  name: string;
  description: string;
  functionality_ids: string[];
}

type Failure = { ok: false; code: string; message: string };
type Sent = { ok: true; body: unknown } | Failure;

export type UsersResult =
  | { ok: true; items: AdminUser[]; meta: AdminPageMeta }
  | Failure;
export type UserResult = { ok: true; user: AdminUser } | Failure;
export type RolesResult = { ok: true; items: AdminRole[] } | Failure;
export type RoleResult = { ok: true; role: AdminRole } | Failure;
export type FunctionalitiesResult = { ok: true; items: AdminFunctionality[] } | Failure;
export type AdminVoidResult = { ok: true } | Failure;

const ADMIN_URL = `${API_URL}/users/administration`;

const send = async (
  url: string,
  init: RequestInit,
  language: Language,
): Promise<Sent> => {
  try {
    const response = await authorizedFetch(
      url,
      { credentials: "include", ...init },
      language,
    );
    if (!response.ok) return await readError(response, language);
    if (response.status === 204) return { ok: true, body: null };
    return { ok: true, body: (await response.json()) as unknown };
  } catch (error) {
    console.error("!!! Error administration request :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const searchUsers = async (
  language: Language,
  query: UserSearchQuery,
): Promise<UsersResult> => {
  const params = new URLSearchParams({ query: query.query });
  if (query.includeDeleted) params.set("include_deleted", "true");
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));

  const result = await send(`${ADMIN_URL}?${params}`, { method: "GET" }, language);
  if (!result.ok) return result;
  const body = result.body as { items: AdminUser[]; meta: AdminPageMeta };
  return { ok: true, items: body.items, meta: body.meta };
};

export const updateUser = async (
  language: Language,
  userId: string,
  update: UserUpdate,
): Promise<UserResult> => {
  const result = await send(
    `${ADMIN_URL}/${userId}`,
    { ...json(update), method: "PATCH" },
    language,
  );
  if (!result.ok) return result;
  return { ok: true, user: result.body as AdminUser };
};

export const deleteUser = async (
  language: Language,
  userId: string,
): Promise<AdminVoidResult> => {
  const result = await send(`${ADMIN_URL}/${userId}`, { method: "DELETE" }, language);
  if (!result.ok) return result;
  return { ok: true };
};

export const listRoles = async (language: Language): Promise<RolesResult> => {
  const result = await send(`${ADMIN_URL}/roles`, { method: "GET" }, language);
  if (!result.ok) return result;
  return { ok: true, items: (result.body as { items: AdminRole[] }).items };
};

export const createRole = async (
  language: Language,
  input: RoleInput,
): Promise<RoleResult> => {
  const result = await send(`${ADMIN_URL}/roles`, json(input), language);
  if (!result.ok) return result;
  return { ok: true, role: result.body as AdminRole };
};

export const updateRole = async (
  language: Language,
  roleId: string,
  input: RoleInput,
): Promise<RoleResult> => {
  const result = await send(
    `${ADMIN_URL}/roles/${roleId}`,
    { ...json(input), method: "PUT" },
    language,
  );
  if (!result.ok) return result;
  return { ok: true, role: result.body as AdminRole };
};

export const deleteRole = async (
  language: Language,
  roleId: string,
): Promise<AdminVoidResult> => {
  const result = await send(
    `${ADMIN_URL}/roles/${roleId}`,
    { method: "DELETE" },
    language,
  );
  if (!result.ok) return result;
  return { ok: true };
};

export const listFunctionalities = async (
  language: Language,
): Promise<FunctionalitiesResult> => {
  const result = await send(
    `${ADMIN_URL}/functionalities`,
    { method: "GET" },
    language,
  );
  if (!result.ok) return result;
  return {
    ok: true,
    items: (result.body as { items: AdminFunctionality[] }).items,
  };
};
