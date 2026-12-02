import type { Language } from "../../shared/types";

export interface ArticlesText {
  title: string;
  intro: string;
  searchLabel: string;
  searchPlaceholder: string;
  tags: string;
  clearFilters: string;
  loading: string;
  empty: string;
  failure: string;
  notFound: string;
  backToArticles: string;
  articleUpdated: string;
  breadcrumbLabel: string;
  childArticles: string;
}

export const articlesText: Record<Language, ArticlesText> = {
  ES: {
    title: "Artículos",
    intro: "Notas técnicas sobre lo que construyo y lo que aprendo al construirlo.",
    searchLabel: "Buscar artículos",
    searchPlaceholder: "Título del artículo",
    tags: "Etiquetas",
    clearFilters: "Limpiar filtros",
    loading: "Cargando artículos…",
    empty: "Ningún artículo coincide con los filtros.",
    failure: "No se pudieron cargar los artículos.",
    notFound: "El artículo solicitado no existe en este idioma.",
    backToArticles: "Volver a los artículos",
    articleUpdated: "Actualizado el",
    breadcrumbLabel: "Artículos padres",
    childArticles: "Artículos hijos",
  },
  EN: {
    title: "Articles",
    intro: "Technical notes about what I build and what I learn while building it.",
    searchLabel: "Search articles",
    searchPlaceholder: "Article title",
    tags: "Tags",
    clearFilters: "Clear filters",
    loading: "Loading articles…",
    empty: "No article matches the filters.",
    failure: "The articles could not be loaded.",
    notFound: "The requested article does not exist in this language.",
    backToArticles: "Back to articles",
    articleUpdated: "Updated on",
    breadcrumbLabel: "Parent articles",
    childArticles: "Child articles",
  },
};
