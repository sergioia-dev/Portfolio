import { API_URL } from "../environment";
import type { Language } from "../types";
import { authorizedFetch, NETWORK_MESSAGE, readError } from "./profileApi";

export interface ArticleTag {
  id: string;
  name: string;
}

export interface ArticleTranslation {
  language: Language;
  title: string;
  description: string;
  raw_markdown?: string;
  rendered_html?: string;
  updated_at: string;
}

export interface ArticleLink {
  id: string;
  title: string;
  image_url: string;
  created_at: string;
}

export interface Article {
  id: string;
  image_url: string;
  parent_id?: string | null;
  tags: ArticleTag[];
  translation: ArticleTranslation;
}

export interface ArticleDetail extends Article {
  created_at: string;
  ancestors: ArticleLink[];
  children: ArticleLink[];
}

export interface ArticleTranslationInput {
  language: Language;
  title: string;
  description: string;
  raw_markdown: string;
}

export interface ArticlePayload {
  image: File | null;
  tag_ids: string[];
  parent_id?: string | null;
  translations: ArticleTranslationInput[];
}

export type ArticleListResult =
  | { ok: true; articles: Article[] }
  | { ok: false; code: string; message: string };

export type ArticleWriteResult =
  | { ok: true; id: string }
  | { ok: false; code: string; message: string };

export type ArticleDetailResult =
  | { ok: true; article: ArticleDetail | null }
  | { ok: false; code: string; message: string };

export type ArticleDeleteResult =
  | { ok: true }
  | { ok: false; code: string; message: string };

const endpoint = (path: string, language: Language) =>
  `${API_URL}/portfolio/articles${path}?language=${language.toLowerCase()}`;

const isLink = (value: unknown): value is ArticleLink => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<ArticleLink>;
  return typeof item.id === "string" && typeof item.title === "string";
};

const links = (value: unknown): ArticleLink[] =>
  Array.isArray(value) ? value.filter(isLink) : [];

const isArticle = (value: unknown): value is Article => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<Article>;
  return (
    typeof item.id === "string" &&
    typeof item.translation === "object" &&
    item.translation !== null &&
    typeof item.translation.title === "string"
  );
};

export interface ArticleListQuery {
  match?: string;
  tagIds?: string[];
  sort?: "updated_at_desc" | "updated_at_asc" | "title_asc";
  limit?: number;
}

export const fetchArticles = async (
  userId: string,
  language: Language,
  query: ArticleListQuery = {},
): Promise<ArticleListResult> => {
  try {
    const params = new URLSearchParams({
      language: language.toLowerCase(),
      limit: String(Math.min(Math.max(query.limit ?? 100, 1), 100)),
      sort: query.sort ?? "updated_at_desc",
    });
    const match = query.match?.trim() ?? "";
    if (match !== "") params.set("match", match);
    for (const tagId of query.tagIds ?? []) params.append("tag_id", tagId);

    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/articles?${params.toString()}`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (!response.ok) return await readError(response, language);

    const body = (await response.json()) as { items?: unknown };
    const articles = Array.isArray(body.items)
      ? body.items.filter(isArticle)
      : [];
    return { ok: true, articles };
  } catch (error) {
    console.error("!!! Error fetching articles :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const fetchArticle = async (
  userId: string,
  id: string,
  language: Language,
): Promise<ArticleDetailResult> => {
  try {
    const response = await authorizedFetch(
      `${API_URL}/users/${userId}/portfolio/articles/${id}?language=${language.toLowerCase()}`,
      { method: "GET", credentials: "include", cache: "no-store" },
      language,
    );

    if (response.status === 404) return { ok: true, article: null };
    if (!response.ok) return await readError(response, language);
    const item: unknown = await response.json();
    if (!isArticle(item)) {
      return { ok: false, code: "UNKNOWN", message: NETWORK_MESSAGE[language] };
    }
    const detail = item as ArticleDetail;
    return {
      ok: true,
      article: {
        ...detail,
        ancestors: links(detail.ancestors),
        children: links(detail.children),
      },
    };
  } catch (error) {
    console.error("!!! Error fetching article :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

const toFormData = (payload: ArticlePayload): FormData => {
  const form = new FormData();
  if (payload.image) form.append("image", payload.image);
  if (payload.parent_id !== undefined) form.append("parent_id", payload.parent_id ?? "");
  form.append("translations", JSON.stringify(payload.translations));
  form.append("tag_ids", JSON.stringify(payload.tag_ids));
  return form;
};

const write = async (
  url: string,
  method: string,
  payload: ArticlePayload,
  language: Language,
): Promise<ArticleWriteResult> => {
  try {
    const response = await authorizedFetch(
      url,
      {
        method,
        credentials: "include",
        body: toFormData(payload),
      },
      language,
    );

    if (!response.ok) return await readError(response, language);
    const body = (await response.json()) as { id?: string };
    if (typeof body.id !== "string") {
      return { ok: false, code: "UNKNOWN", message: NETWORK_MESSAGE[language] };
    }
    return { ok: true, id: body.id };
  } catch (error) {
    console.error("!!! Error saving article :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};

export const createArticle = (
  payload: ArticlePayload,
  language: Language,
): Promise<ArticleWriteResult> =>
  write(endpoint("", language), "POST", payload, language);

export const updateArticle = (
  id: string,
  payload: ArticlePayload,
  language: Language,
): Promise<ArticleWriteResult> =>
  write(endpoint(`/${id}`, language), "PUT", payload, language);

export const deleteArticle = async (
  id: string,
  language: Language,
): Promise<ArticleDeleteResult> => {
  try {
    const response = await authorizedFetch(
      endpoint(`/${id}`, language),
      { method: "DELETE", credentials: "include" },
      language,
    );

    if (response.status === 404) return { ok: true };
    if (!response.ok) return await readError(response, language);
    return { ok: true };
  } catch (error) {
    console.error("!!! Error deleting article :\n", error);
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE[language] };
  }
};
