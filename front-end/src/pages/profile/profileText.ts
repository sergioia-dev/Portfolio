import type { Language } from "../../shared/types";

export type ProfileFieldName =
  | "username"
  | "email"
  | "password"
  | "full_name"
  | "phone"
  | "country"
  | "github_url"
  | "gitlab_url"
  | "linkedin_url"
  | "daily_dev_url"
  | "business_email";

export interface ProfileText {
  title: string;
  loading: string;
  save: string;
  saving: string;
  saved: string;
  noChanges: string;
  logout: string;
  deleteAccount: string;
  logoutConfirm: string;
  back: string;
  sectionsLabel: string;
  tabInfo: string;
  tabSkills: string;
  roleLabel: string;
  providerLabel: string;
  passwordUnavailable: string;
  deleting: string;
  deleteConfirm: string;
  image: string;
  removeImage: string;
  skillsTitle: string;
  skillsEmpty: string;
  addSkill: string;
  editSkill: string;
  deleteSkill: string;
  skillSaved: string;
  skillDeleteConfirm: string;
  skillName: string;
  skillOrder: string;
  skillOrderHint: string;
  skillMoveLeft: string;
  skillMoveRight: string;
  skillDocs: string;
  skillImage: string;
  skillRemoveImage: string;
  skillFilterable: string;
  skillCreate: string;
  skillSave: string;
  skillSaving: string;
  skillCancel: string;
  experienceOrder: string;
  experienceImage: string;
  experienceRemoveImage: string;
  tabExperiences: string;
  experiencesTitle: string;
  experiencesEmpty: string;
  addExperience: string;
  editExperience: string;
  deleteExperience: string;
  experienceSaved: string;
  experienceDeleteConfirm: string;
  experienceWebsite: string;
  experienceStart: string;
  experienceEnd: string;
  experienceTitle: string;
  experienceDescription: string;
  experienceTranslations: string;
  experienceCollection: string;
  experienceCuration: string;
  experienceCreate: string;
  experienceSave: string;
  experienceSaving: string;
  experienceCancel: string;
  experiencePresent: string;
  tabProjects: string;
  projectsTitle: string;
  addProject: string;
  editProject: string;
  deleteProject: string;
  projectsEmpty: string;
  projectSaved: string;
  projectDeleteConfirm: string;
  projectSaving: string;
  projectCreate: string;
  projectSave: string;
  projectCancel: string;
  projectRepository: string;
  projectWebsite: string;
  projectTags: string;
  projectTranslations: string;
  projectTitle: string;
  projectDescription: string;
  projectRequired: string;
  projectMoveLeft: string;
  projectMoveRight: string;
  tabContributions: string;
  contributionsTitle: string;
  addContribution: string;
  editContribution: string;
  deleteContribution: string;
  contributionsEmpty: string;
  contributionSaved: string;
  contributionDeleteConfirm: string;
  contributionSaving: string;
  contributionCreate: string;
  contributionSave: string;
  contributionCancel: string;
  contributionProjectUrl: string;
  contributionPullRequestUrl: string;
  contributionTranslations: string;
  contributionTitle: string;
  contributionDescription: string;
  contributionRequired: string;
  contributionProject: string;
  contributionPullRequest: string;
  tabArticles: string;
  articlesTitle: string;
  articlesEmpty: string;
  addArticle: string;
  editArticle: string;
  deleteArticle: string;
  articleSaved: string;
  articleLoadFailed: string;
  articleDeleteConfirm: string;
  articleSaving: string;
  articleCreate: string;
  articleSave: string;
  articleCancel: string;
  articleParent: string;
  articleParentNone: string;
  articleImage: string;
  articleImageHint: string;
  articleReplaceImage: string;
  articleTranslations: string;
  articleTitle: string;
  articleDescription: string;
  articleBody: string;
  articleBodyPlaceholder: string;
  articlePreview: string;
  articleRequired: string;
  articleUpdated: string;
  articleImageRequired: string;
  tabCertifications: string;
  tabsScrollLeft: string;
  tabsScrollRight: string;
  certificationsTitle: string;
  certificationsEmpty: string;
  addCertification: string;
  editCertification: string;
  deleteCertification: string;
  certificationDeleteConfirm: string;
  certificationSaved: string;
  certificationSaving: string;
  certificationCreate: string;
  certificationSave: string;
  certificationCancel: string;
  certificationDocument: string;
  certificationReplaceDocument: string;
  certificationDocumentHint: string;
  certificationOpenDocument: string;
  certificationTranslations: string;
  certificationTitle: string;
  certificationDescription: string;
  certificationRequired: string;
  certificationDocumentRequired: string;
  addTag: string;
  fields: Record<ProfileFieldName, string>;
}

export const profileText: Record<Language, ProfileText> = {
  ES: {
    title: "Perfil",
    loading: "Cargando perfil...",
    save: "Guardar cambios",
    saving: "Guardando...",
    saved: "Perfil actualizado.",
    noChanges: "No hay cambios para guardar.",
    logout: "Cerrar sesión",
    deleteAccount: "Eliminar cuenta",
    deleting: "Eliminando...",
    logoutConfirm: "¿Cerrar sesión?",
    back: "Volver",
    sectionsLabel: "Secciones del perfil",
    tabInfo: "Información",
    tabSkills: "Habilidades",
    roleLabel: "Rol",
    providerLabel: "Proveedor",
    passwordUnavailable:
      "La contraseña se gestiona con tu proveedor de acceso.",
    deleteConfirm:
      "¿Seguro que quieres eliminar tu cuenta? Esta acción no se puede deshacer.",
    image: "Imagen de perfil",
    removeImage: "Quitar imagen",
    skillsTitle: "Habilidades",
    skillsEmpty: "Aún no hay habilidades.",
    addSkill: "Agregar habilidad",
    editSkill: "Editar habilidad",
    deleteSkill: "Eliminar habilidad",
    skillSaved: "Habilidades actualizadas.",
    skillDeleteConfirm: "¿Eliminar esta habilidad?",
    skillName: "Nombre",
    skillOrder: "Orden",
    skillOrderHint: "1 se muestra primero",
    skillMoveLeft: "Mover antes",
    skillMoveRight: "Mover después",
    skillDocs: "Enlace a la documentación",
    skillImage: "Icono (SVG)",
    skillRemoveImage: "Quitar icono",
    skillFilterable: "Mostrar en el filtro de habilidades",
    skillCreate: "Crear habilidad",
    skillSave: "Guardar habilidad",
    skillSaving: "Guardando...",
    skillCancel: "Cancelar",
    experienceOrder: "Orden",
    experienceImage: "Imagen (SVG, opcional)",
    experienceRemoveImage: "Eliminar la imagen actual",
    tabExperiences: "Experiencias",
    experiencesTitle: "Experiencias",
    experiencesEmpty: "Aún no hay experiencias.",
    addExperience: "Añadir experiencia",
    editExperience: "Editar experiencia",
    deleteExperience: "Eliminar experiencia",
    experienceSaved: "Experiencias actualizadas.",
    experienceDeleteConfirm: "¿Eliminar esta experiencia?",
    experienceWebsite: "Sitio web",
    experienceStart: "Inicio",
    experienceEnd: "Fin",
    experienceTitle: "Título",
    experienceDescription: "Descripción",
    experienceTranslations: "Contenido por idioma",
    experienceCollection: "Experiencia",
    experienceCuration: "Gestiona los roles y etapas de tu trayectoria.",
    experienceCreate: "Crear experiencia",
    experienceSave: "Guardar experiencia",
    experienceSaving: "Guardando...",
    experienceCancel: "Cancelar",
    experiencePresent: "Actualidad",
    tabProjects: "Proyectos",
    projectsTitle: "Mis proyectos",
    addProject: "Añadir proyecto",
    editProject: "Editar proyecto",
    deleteProject: "Eliminar proyecto",
    projectsEmpty: "Aún no hay proyectos.",
    projectSaved: "Proyecto guardado",
    projectDeleteConfirm: "¿Eliminar este proyecto?",
    projectSaving: "Guardando...",
    projectCreate: "Crear proyecto",
    projectSave: "Guardar cambios",
    projectCancel: "Cancelar",
    projectRepository: "Repositorio",
    projectWebsite: "Sitio web",
    projectTags: "Etiquetas",
    projectTranslations: "Contenido por idioma",
    projectTitle: "Título",
    projectDescription: "Descripción",
    projectRequired: "Completa el repositorio y al menos un idioma.",
    projectMoveLeft: "Mover a la izquierda",
    projectMoveRight: "Mover a la derecha",
    tabContributions: "Contribuciones",
    contributionsTitle: "Contribuciones",
    addContribution: "Agregar contribución",
    editContribution: "Editar contribución",
    deleteContribution: "Eliminar contribución",
    contributionsEmpty: "Aún no hay contribuciones.",
    contributionSaved: "Contribución guardada",
    contributionDeleteConfirm: "¿Eliminar esta contribución?",
    contributionSaving: "Guardando...",
    contributionCreate: "Crear contribución",
    contributionSave: "Guardar cambios",
    contributionCancel: "Cancelar",
    contributionProjectUrl: "Proyecto",
    contributionPullRequestUrl: "Pull request",
    contributionTranslations: "Contenido por idioma",
    contributionTitle: "Título",
    contributionDescription: "Descripción",
    contributionRequired:
      "Completa el título y la descripción de al menos un idioma.",
    contributionProject: "Ver proyecto",
    contributionPullRequest: "Ver pull request",
    tabArticles: "Artículos",
    articlesTitle: "Mis artículos",
    articlesEmpty: "Aún no hay artículos.",
    addArticle: "Añadir artículo",
    editArticle: "Editar artículo",
    deleteArticle: "Eliminar artículo",
    articleSaved: "Artículo guardado",
    articleLoadFailed: "No se pudo cargar el artículo.",
    articleDeleteConfirm: "¿Eliminar este artículo?",
    articleSaving: "Guardando...",
    articleCreate: "Crear artículo",
    articleSave: "Guardar cambios",
    articleCancel: "Cancelar",
    articleParent: "Artículo padre",
    articleParentNone: "Sin artículo padre",
    articleImage: "Imagen de portada",
    articleImageHint: "JPEG, PNG o WebP, máximo 5 MB.",
    articleReplaceImage: "Reemplazar imagen",
    articleTranslations: "Contenido por idioma",
    articleTitle: "Título",
    articleDescription: "Descripción",
    articleBody: "Markdown",
    articleBodyPlaceholder: "Escribe en Markdown...",
    articlePreview: "Vista previa",
    articleRequired: "Completa el título de al menos un idioma.",
    articleUpdated: "Actualizado",
    articleImageRequired: "Selecciona una imagen de portada.",
    tabCertifications: "Certificaciones",
    tabsScrollLeft: "Desplazar secciones a la izquierda",
    tabsScrollRight: "Desplazar secciones a la derecha",
    certificationsTitle: "Mis certificaciones",
    certificationsEmpty: "Aún no hay certificaciones.",
    addCertification: "Añadir certificación",
    editCertification: "Editar certificación",
    deleteCertification: "Eliminar certificación",
    certificationDeleteConfirm: "¿Eliminar esta certificación?",
    certificationSaved: "Certificación guardada.",
    certificationSaving: "Guardando…",
    certificationCreate: "Crear certificación",
    certificationSave: "Guardar certificación",
    certificationCancel: "Cancelar",
    certificationDocument: "Documento",
    certificationReplaceDocument: "Reemplazar documento",
    certificationDocumentHint: "PDF, máximo 10 MB.",
    certificationOpenDocument: "Ver documento",
    certificationTranslations: "Traducciones",
    certificationTitle: "Título",
    certificationDescription: "Descripción",
    certificationRequired: "Completa el título de al menos un idioma.",
    certificationDocumentRequired: "Selecciona el PDF de la certificación.",
    addTag: "Nueva etiqueta",
    fields: {
      username: "Usuario",
      email: "Correo",
      password: "Nueva contraseña",
      full_name: "Nombre completo",
      phone: "Teléfono",
      country: "País",
      github_url: "GitHub",
      gitlab_url: "GitLab",
      linkedin_url: "LinkedIn",
      daily_dev_url: "daily.dev",
      business_email: "Correo de contacto",
    },
  },
  EN: {
    title: "Profile",
    loading: "Loading profile...",
    save: "Save changes",
    saving: "Saving...",
    saved: "Profile updated.",
    noChanges: "There are no changes to save.",
    logout: "Log out",
    deleteAccount: "Delete account",
    deleting: "Deleting...",
    logoutConfirm: "Log out of your account?",
    back: "Back",
    sectionsLabel: "Profile sections",
    tabInfo: "Information",
    tabSkills: "Skills",
    roleLabel: "Role",
    providerLabel: "Provider",
    passwordUnavailable: "Your password is managed by your sign-in provider.",
    deleteConfirm:
      "Are you sure you want to delete your account? This action cannot be undone.",
    image: "Profile picture",
    removeImage: "Remove image",
    skillsTitle: "Skills",
    skillsEmpty: "No skills yet.",
    addSkill: "Add skill",
    editSkill: "Edit skill",
    deleteSkill: "Delete skill",
    skillSaved: "Skills updated.",
    skillDeleteConfirm: "Delete this skill?",
    skillName: "Name",
    skillOrder: "Order",
    skillOrderHint: "1 is shown first",
    skillMoveLeft: "Move earlier",
    skillMoveRight: "Move later",
    skillDocs: "Documentation link",
    skillImage: "Icon (SVG)",
    skillRemoveImage: "Remove icon",
    skillFilterable: "Show in the skills filter",
    skillCreate: "Create skill",
    skillSave: "Save skill",
    skillSaving: "Saving...",
    skillCancel: "Cancel",
    experienceOrder: "Order",
    experienceImage: "Image (SVG, optional)",
    experienceRemoveImage: "Remove the current image",
    tabExperiences: "Experiences",
    experiencesTitle: "Experiences",
    experiencesEmpty: "No experiences yet.",
    addExperience: "Add experience",
    editExperience: "Edit experience",
    deleteExperience: "Delete experience",
    experienceSaved: "Experiences updated.",
    experienceDeleteConfirm: "Delete this experience?",
    experienceWebsite: "Website",
    experienceStart: "Start",
    experienceEnd: "End",
    experienceTitle: "Title",
    experienceDescription: "Description",
    experienceTranslations: "Content per language",
    experienceCollection: "Experience",
    experienceCuration: "Manage the roles and stages of your career.",
    experienceCreate: "Create experience",
    experienceSave: "Save experience",
    experienceSaving: "Saving...",
    experienceCancel: "Cancel",
    experiencePresent: "Present",
    tabProjects: "Projects",
    projectsTitle: "My projects",
    addProject: "Add project",
    editProject: "Edit project",
    deleteProject: "Delete project",
    projectsEmpty: "No projects yet.",
    projectSaved: "Project saved",
    projectDeleteConfirm: "Delete this project?",
    projectSaving: "Saving...",
    projectCreate: "Create project",
    projectSave: "Save changes",
    projectCancel: "Cancel",
    projectRepository: "Repository",
    projectWebsite: "Website",
    projectTags: "Tags",
    projectTranslations: "Translations",
    projectTitle: "Title",
    projectDescription: "Description",
    projectRequired: "Fill in the repository and at least one language.",
    projectMoveLeft: "Move left",
    projectMoveRight: "Move right",
    tabContributions: "Contributions",
    contributionsTitle: "Contributions",
    addContribution: "Add contribution",
    editContribution: "Edit contribution",
    deleteContribution: "Delete contribution",
    contributionsEmpty: "No contributions yet.",
    contributionSaved: "Contribution saved",
    contributionDeleteConfirm: "Delete this contribution?",
    contributionSaving: "Saving...",
    contributionCreate: "Create contribution",
    contributionSave: "Save changes",
    contributionCancel: "Cancel",
    contributionProjectUrl: "Project",
    contributionPullRequestUrl: "Pull request",
    contributionTranslations: "Translations",
    contributionTitle: "Title",
    contributionDescription: "Description",
    contributionRequired:
      "Fill in the title and description of at least one language.",
    contributionProject: "View project",
    contributionPullRequest: "View pull request",
    tabArticles: "Articles",
    articlesTitle: "My articles",
    articlesEmpty: "No articles yet.",
    addArticle: "Add article",
    editArticle: "Edit article",
    deleteArticle: "Delete article",
    articleSaved: "Article saved",
    articleLoadFailed: "The article could not be loaded.",
    articleDeleteConfirm: "Delete this article?",
    articleSaving: "Saving...",
    articleCreate: "Create article",
    articleSave: "Save changes",
    articleCancel: "Cancel",
    articleParent: "Parent article",
    articleParentNone: "No parent article",
    articleImage: "Cover image",
    articleImageHint: "JPEG, PNG or WebP, max 5 MB.",
    articleReplaceImage: "Replace image",
    articleTranslations: "Translations",
    articleTitle: "Title",
    articleDescription: "Description",
    articleBody: "Markdown",
    articleBodyPlaceholder: "Write in Markdown...",
    articlePreview: "Preview",
    articleRequired: "Fill in the title of at least one language.",
    articleUpdated: "Updated",
    articleImageRequired: "Select a cover image.",
    tabCertifications: "Certifications",
    tabsScrollLeft: "Scroll sections left",
    tabsScrollRight: "Scroll sections right",
    certificationsTitle: "My certifications",
    certificationsEmpty: "No certifications yet.",
    addCertification: "Add certification",
    editCertification: "Edit certification",
    deleteCertification: "Delete certification",
    certificationDeleteConfirm: "Delete this certification?",
    certificationSaved: "Certification saved.",
    certificationSaving: "Saving…",
    certificationCreate: "Create certification",
    certificationSave: "Save certification",
    certificationCancel: "Cancel",
    certificationDocument: "Document",
    certificationReplaceDocument: "Replace document",
    certificationDocumentHint: "PDF, up to 10 MB.",
    certificationOpenDocument: "View document",
    certificationTranslations: "Translations",
    certificationTitle: "Title",
    certificationDescription: "Description",
    certificationRequired: "Fill in the title of at least one language.",
    certificationDocumentRequired: "Select the certification PDF.",
    addTag: "New tag",
    fields: {
      username: "Username",
      email: "Email",
      password: "New password",
      full_name: "Full name",
      phone: "Phone",
      country: "Country",
      github_url: "GitHub",
      gitlab_url: "GitLab",
      linkedin_url: "LinkedIn",
      daily_dev_url: "daily.dev",
      business_email: "Business email",
    },
  },
};
