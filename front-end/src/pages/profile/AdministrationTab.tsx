import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  createRole,
  deleteRole,
  deleteUser,
  listFunctionalities,
  listRoles,
  searchUsers,
  updateRole,
  updateUser,
} from "../../shared/administration/administrationApi";
import type {
  AdminFunctionality,
  AdminPageMeta,
  AdminRole,
  AdminUser,
  UserUpdate,
} from "../../shared/administration/administrationApi";
import type { Language } from "../../shared/types";
import { administrationText } from "./administrationText";
import styles from "./AdministrationTab.module.css";

type LoadStatus = "IDLE" | "LOADING" | "READY" | "FAILURE";

interface UserEditor {
  user: AdminUser;
  username: string;
  email: string;
  roleId: string;
}

interface RoleEditor {
  role: AdminRole | null;
  name: string;
  description: string;
  functionalityIds: string[];
}

const SEARCH_DEBOUNCE_MS = 300;
const PAGE_SIZE = 20;
const ADMINISTRATOR = "ADMINISTRATOR";

const describeError = (language: Language, code: string, message: string) =>
  administrationText[language].errors[code] ?? message;

const grantsAdministration = (role: AdminRole) =>
  role.functionalities.some((functionality) => functionality.name === ADMINISTRATOR);

export function AdministrationTab({ language }: { language: Language }) {
  const text = administrationText[language];
  const describe = (code: string, message: string) =>
    describeError(language, code, message);

  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<AdminPageMeta | null>(null);
  const [usersStatus, setUsersStatus] = useState<LoadStatus>("IDLE");
  const [usersError, setUsersError] = useState<string | null>(null);
  const [usersReload, setUsersReload] = useState(0);
  const [banner, setBanner] = useState<string | null>(null);

  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [functionalities, setFunctionalities] = useState<AdminFunctionality[]>(
    [],
  );
  const [catalogStatus, setCatalogStatus] = useState<LoadStatus>("IDLE");
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogReload, setCatalogReload] = useState(0);

  const [userEditor, setUserEditor] = useState<UserEditor | null>(null);
  const [userPending, setUserPending] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [roleEditor, setRoleEditor] = useState<RoleEditor | null>(null);
  const [rolePending, setRolePending] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);

  const userDialogRef = useRef<HTMLDialogElement>(null);
  const roleDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(term.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [term]);

  useEffect(() => {
    if (search === "") return;
    let cancelled = false;

    const run = async () => {
      setUsersStatus("LOADING");
      setUsersError(null);
      const result = await searchUsers(language, {
        query: search,
        includeDeleted,
        page,
        limit: PAGE_SIZE,
      });
      if (cancelled) return;
      if (!result.ok) {
        setUsers([]);
        setMeta(null);
        setUsersStatus("FAILURE");
        setUsersError(describeError(language, result.code, result.message));
        if (result.code === "MSG-5")
          setBanner(administrationText[language].noPermission);
        return;
      }
      setUsers(result.items);
      setMeta(result.meta);
      setUsersStatus("READY");
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [search, includeDeleted, page, usersReload, language]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setCatalogStatus("LOADING");
      setCatalogError(null);
      const [rolesResult, functionalitiesResult] = await Promise.all([
        listRoles(language),
        listFunctionalities(language),
      ]);
      if (cancelled) return;
      if (!rolesResult.ok) {
        setCatalogStatus("FAILURE");
        setCatalogError(
          describeError(language, rolesResult.code, rolesResult.message),
        );
        if (rolesResult.code === "MSG-5")
          setBanner(administrationText[language].noPermission);
        return;
      }
      if (!functionalitiesResult.ok) {
        setCatalogStatus("FAILURE");
        setCatalogError(
          describeError(
            language,
            functionalitiesResult.code,
            functionalitiesResult.message,
          ),
        );
        return;
      }
      setRoles(rolesResult.items);
      setFunctionalities(functionalitiesResult.items);
      setCatalogStatus("READY");
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [language, catalogReload]);

  useEffect(() => {
    const dialog = userDialogRef.current;
    if (!userEditor || !dialog || dialog.open) return;
    dialog.showModal();
  }, [userEditor]);

  useEffect(() => {
    const dialog = roleDialogRef.current;
    if (!roleEditor || !dialog || dialog.open) return;
    dialog.showModal();
  }, [roleEditor]);

  const openUserEditor = (user: AdminUser) => {
    setUserError(null);
    setUserEditor({
      user,
      username: user.username ?? "",
      email: user.email ?? "",
      roleId: user.is_administrator
        ? ""
        : (roles.find((role) => role.name === user.role)?.id ?? ""),
    });
  };

  const closeUserEditor = () => {
    userDialogRef.current?.close();
    setUserEditor(null);
  };

  const openRoleEditor = (role: AdminRole | null) => {
    setRoleError(null);
    setRoleEditor({
      role,
      name: role?.name ?? "",
      description: role?.description ?? "",
      functionalityIds: role?.functionalities.map((item) => item.id) ?? [],
    });
  };

  const closeRoleEditor = () => {
    roleDialogRef.current?.close();
    setRoleEditor(null);
  };

  const handleUserSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userEditor) return;

    const changes: UserUpdate = {};
    const currentRoleId = userEditor.user.is_administrator
      ? ""
      : (roles.find((role) => role.name === userEditor.user.role)?.id ?? "");
    if (userEditor.username !== (userEditor.user.username ?? "")) {
      changes.username = userEditor.username;
    }
    if (userEditor.email !== (userEditor.user.email ?? "")) {
      changes.email = userEditor.email;
    }
    if (userEditor.roleId !== currentRoleId && userEditor.roleId !== "") {
      changes.rol_id = userEditor.roleId;
    }
    if (Object.keys(changes).length === 0) {
      closeUserEditor();
      return;
    }

    setUserPending(true);
    setUserError(null);
    const result = await updateUser(language, userEditor.user.id, changes);
    setUserPending(false);
    if (!result.ok) {
      setUserError(describe(result.code, result.message));
      return;
    }
    closeUserEditor();
    setUsersReload((value) => value + 1);
  };

  const handleUserDelete = async (user: AdminUser) => {
    if (!window.confirm(text.confirmDeleteUser)) return;
    const result = await deleteUser(language, user.id);
    if (!result.ok) {
      setUsersError(describe(result.code, result.message));
      return;
    }
    setUsersReload((value) => value + 1);
  };

  const handleRoleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!roleEditor) return;

    const input = {
      name: roleEditor.name.trim(),
      description: roleEditor.description.trim(),
      functionality_ids: roleEditor.functionalityIds,
    };

    setRolePending(true);
    setRoleError(null);
    const result =
      roleEditor.role === null
        ? await createRole(language, input)
        : await updateRole(language, roleEditor.role.id, input);
    setRolePending(false);
    if (!result.ok) {
      setRoleError(describe(result.code, result.message));
      return;
    }
    closeRoleEditor();
    setCatalogReload((value) => value + 1);
  };

  const handleRoleDelete = async (role: AdminRole) => {
    if (!window.confirm(text.confirmDeleteRole)) return;
    const result = await deleteRole(language, role.id);
    if (!result.ok) {
      setCatalogError(describe(result.code, result.message));
      return;
    }
    setCatalogReload((value) => value + 1);
  };

  const editableRoles = roles.filter((role) => !grantsAdministration(role));

  return (
    <section className={styles.admin} aria-labelledby="administration-title">
      <h2 className={styles.heading} id="administration-title">
        {text.title}
      </h2>

      {banner ? (
        <p className={styles.error} role="alert">
          {banner}
        </p>
      ) : null}

      <div className={styles.block}>
        <h3 className={styles.blockTitle}>{text.usersTitle}</h3>

        <label className={styles.field}>
          <span>{text.searchLabel}</span>
          <input
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={text.searchPlaceholder}
            maxLength={255}
            autoComplete="off"
          />
        </label>

        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={includeDeleted}
            onChange={() => {
              setIncludeDeleted((value) => !value);
              setPage(1);
            }}
          />
          <span>{text.includeDeleted}</span>
        </label>

        {search === "" ? (
          <p className={styles.hint}>{text.searchHint}</p>
        ) : null}
        {usersStatus === "LOADING" ? <p>{text.loading}</p> : null}
        {usersStatus === "FAILURE" && usersError ? (
          <p className={styles.error} role="alert">
            {usersError}
          </p>
        ) : null}
        {usersStatus === "READY" && users.length === 0 ? (
          <p className={styles.hint}>{text.empty}</p>
        ) : null}

        <ul className={styles.userList}>
          {users.map((user) => (
            <li key={user.id} className={styles.userCard}>
              <div className={styles.userIdentity}>
                <strong>
                  {user.information?.full_name || user.username || user.email}
                </strong>
                <span className={styles.userMeta}>
                  {[user.username, user.email].filter(Boolean).join(" · ")}
                </span>
                <span className={styles.userMeta}>
                  {user.provider} · {user.role}
                </span>
              </div>
              {user.is_deleted ? (
                <span className={styles.badge}>{text.deletedBadge}</span>
              ) : null}
              <div className={styles.actions}>
                <button type="button" onClick={() => openUserEditor(user)}>
                  {text.edit}
                </button>
                <button
                  type="button"
                  className={styles.danger}
                  disabled={user.is_deleted || user.is_administrator}
                  onClick={() => void handleUserDelete(user)}
                >
                  {text.remove}
                </button>
              </div>
            </li>
          ))}
        </ul>

        {meta && meta.total_pages > 1 ? (
          <div className={styles.pager}>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              {text.previous}
            </button>
            <span>
              {text.page} {meta.page} / {meta.total_pages}
            </span>
            <button
              type="button"
              disabled={page >= meta.total_pages}
              onClick={() => setPage((value) => value + 1)}
            >
              {text.next}
            </button>
          </div>
        ) : null}
      </div>

      <div className={styles.block}>
        <div className={styles.blockHeader}>
          <h3 className={styles.blockTitle}>{text.rolesTitle}</h3>
          <button
            type="button"
            className={styles.createButton}
            onClick={() => openRoleEditor(null)}
          >
            {text.createRole}
          </button>
        </div>

        {catalogStatus === "LOADING" ? <p>{text.loading}</p> : null}
        {catalogStatus === "FAILURE" && catalogError ? (
          <p className={styles.error} role="alert">
            {catalogError}
          </p>
        ) : null}

        <ul className={styles.roleList}>
          {roles.map((role) => (
            <li key={role.id} className={styles.roleCard}>
              <strong>{role.name}</strong>
              <span className={styles.userMeta}>{role.description}</span>
              <span className={styles.userMeta}>
                {role.functionalities
                  .map((functionality) => functionality.name)
                  .join(" · ")}
              </span>
              <div className={styles.actions}>
                <button type="button" onClick={() => openRoleEditor(role)}>
                  {text.edit}
                </button>
                <button
                  type="button"
                  className={styles.danger}
                  disabled={grantsAdministration(role)}
                  onClick={() => void handleRoleDelete(role)}
                >
                  {text.remove}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <dialog ref={userDialogRef} className={styles.dialog}>
        {userEditor ? (
          <form className={styles.dialogForm} onSubmit={handleUserSubmit}>
            <h3>{text.edit}</h3>

            <label className={styles.field}>
              <span>{text.username}</span>
              <input
                value={userEditor.username}
                onChange={(event) =>
                  setUserEditor({ ...userEditor, username: event.target.value })
                }
                maxLength={50}
                autoComplete="off"
              />
            </label>

            <label className={styles.field}>
              <span>{text.email}</span>
              <input
                type="email"
                value={userEditor.email}
                onChange={(event) =>
                  setUserEditor({ ...userEditor, email: event.target.value })
                }
                autoComplete="off"
              />
            </label>

            {userEditor.user.is_administrator ? (
              <p className={styles.hint}>{text.administratorRole}</p>
            ) : (
              <label className={styles.field}>
                <span>{text.role}</span>
                <select
                  value={userEditor.roleId}
                  onChange={(event) =>
                    setUserEditor({ ...userEditor, roleId: event.target.value })
                  }
                >
                  <option value="">—</option>
                  {editableRoles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {userError ? (
              <p className={styles.error} role="alert">
                {userError}
              </p>
            ) : null}

            <div className={styles.actions}>
              <button type="submit" disabled={userPending}>
                {userPending ? text.saving : text.save}
              </button>
              <button
                type="button"
                onClick={closeUserEditor}
                disabled={userPending}
              >
                {text.cancel}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>

      <dialog ref={roleDialogRef} className={styles.dialog}>
        {roleEditor ? (
          <form className={styles.dialogForm} onSubmit={handleRoleSubmit}>
            <h3>{roleEditor.role === null ? text.createRole : text.editRole}</h3>

            <label className={styles.field}>
              <span>{text.roleName}</span>
              <input
                value={roleEditor.name}
                onChange={(event) =>
                  setRoleEditor({ ...roleEditor, name: event.target.value })
                }
                maxLength={50}
                required
                autoComplete="off"
              />
            </label>

            <label className={styles.field}>
              <span>{text.roleDescription}</span>
              <textarea
                value={roleEditor.description}
                onChange={(event) =>
                  setRoleEditor({
                    ...roleEditor,
                    description: event.target.value,
                  })
                }
                rows={3}
              />
            </label>

            <fieldset className={styles.functionalities}>
              <legend>{text.roleFunctionalities}</legend>
              {functionalities.map((functionality) => (
                <label key={functionality.id} className={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={roleEditor.functionalityIds.includes(
                      functionality.id,
                    )}
                    onChange={() =>
                      setRoleEditor({
                        ...roleEditor,
                        functionalityIds: roleEditor.functionalityIds.includes(
                          functionality.id,
                        )
                          ? roleEditor.functionalityIds.filter(
                              (id) => id !== functionality.id,
                            )
                          : [...roleEditor.functionalityIds, functionality.id],
                      })
                    }
                  />
                  <span>{functionality.name}</span>
                </label>
              ))}
            </fieldset>

            {roleError ? (
              <p className={styles.error} role="alert">
                {roleError}
              </p>
            ) : null}

            <div className={styles.actions}>
              <button type="submit" disabled={rolePending}>
                {rolePending ? text.saving : text.save}
              </button>
              <button
                type="button"
                onClick={closeRoleEditor}
                disabled={rolePending}
              >
                {text.cancel}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>
    </section>
  );
}
