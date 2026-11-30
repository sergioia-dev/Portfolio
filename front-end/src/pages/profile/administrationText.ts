import type { Language } from "../../shared/types";

export interface AdministrationText {
  tab: string;
  title: string;
  usersTitle: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchHint: string;
  username: string;
  email: string;
  role: string;
  includeDeleted: string;
  loading: string;
  empty: string;
  failure: string;
  previous: string;
  next: string;
  page: string;
  edit: string;
  remove: string;
  deletedBadge: string;
  rolesTitle: string;
  createRole: string;
  editRole: string;
  roleName: string;
  roleDescription: string;
  roleFunctionalities: string;
  save: string;
  saving: string;
  cancel: string;
  confirmDeleteUser: string;
  confirmDeleteRole: string;
  administratorRole: string;
  noPermission: string;
  errors: Record<string, string>;
}

export const administrationText: Record<Language, AdministrationText> = {
  ES: {
    tab: "Administración",
    title: "Administración",
    usersTitle: "Usuarios",
    searchLabel: "Buscar usuarios",
    searchPlaceholder: "Nombre, usuario o correo",
    searchHint: "Escribe al menos un carácter para buscar usuarios.",
    username: "Usuario",
    email: "Correo",
    role: "Rol",
    includeDeleted: "Incluir usuarios eliminados",
    loading: "Cargando…",
    empty: "No hay usuarios que coincidan con la búsqueda.",
    failure: "No fue posible cargar los usuarios.",
    previous: "Anterior",
    next: "Siguiente",
    page: "Página",
    edit: "Editar",
    remove: "Eliminar",
    deletedBadge: "Eliminado",
    rolesTitle: "Roles",
    createRole: "Crear rol",
    editRole: "Editar rol",
    roleName: "Nombre",
    roleDescription: "Descripción",
    roleFunctionalities: "Funcionalidades",
    save: "Guardar",
    saving: "Guardando…",
    cancel: "Cancelar",
    confirmDeleteUser: "¿Eliminar este usuario?",
    confirmDeleteRole: "¿Eliminar este rol?",
    administratorRole: "Rol de administrador",
    noPermission: "Solo los administradores pueden usar esta sección.",
    errors: {
      "MSG-5": "Solo los administradores pueden usar esta sección.",
      "MSG-9": "El usuario indicado no existe.",
      INVALID_FIELD: "Revisa los datos del formulario.",
      INVALID_QUERY_PARAM: "La búsqueda no es válida.",
      INVALID_CREDENTIALS: "Tu sesión expiró, vuelve a iniciar sesión.",
    },
  },
  EN: {
    tab: "Administration",
    title: "Administration",
    usersTitle: "Users",
    searchLabel: "Search users",
    searchPlaceholder: "Name, username or email",
    searchHint: "Type at least one character to search users.",
    username: "Username",
    email: "Email",
    role: "Role",
    includeDeleted: "Include deleted users",
    loading: "Loading…",
    empty: "No users match this search.",
    failure: "The users could not be loaded.",
    previous: "Previous",
    next: "Next",
    page: "Page",
    edit: "Edit",
    remove: "Delete",
    deletedBadge: "Deleted",
    rolesTitle: "Roles",
    createRole: "Create role",
    editRole: "Edit role",
    roleName: "Name",
    roleDescription: "Description",
    roleFunctionalities: "Functionalities",
    save: "Save",
    saving: "Saving…",
    cancel: "Cancel",
    confirmDeleteUser: "Delete this user?",
    confirmDeleteRole: "Delete this role?",
    administratorRole: "Administrator role",
    noPermission: "Only administrators can use this section.",
    errors: {
      "MSG-5": "Only administrators can use this section.",
      "MSG-9": "That user does not exist.",
      INVALID_FIELD: "Check the form values.",
      INVALID_QUERY_PARAM: "That search is not valid.",
      INVALID_CREDENTIALS: "Your session expired, sign in again.",
    },
  },
};
