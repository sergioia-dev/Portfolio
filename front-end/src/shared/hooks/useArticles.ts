import { useEffect, useState } from "react";
import { OWNER_ID } from "../environment";
import { fetchArticles } from "../profile/articlesApi";
import type { Article } from "../profile/articlesApi";
import type { Language } from "../types";

export type ArticlesStatus = "LOADING" | "SUCCESS" | "FAILURE";

export interface ArticlesState {
  status: ArticlesStatus;
  articles: Article[];
}

interface LoadedArticles {
  key: string;
  status: "SUCCESS" | "FAILURE";
  articles: Article[];
}

const SEARCH_DEBOUNCE_MS = 300;

export function useOwnerArticles(
  language: Language,
  match: string,
  tagIds: string[],
): ArticlesState {
  const [loaded, setLoaded] = useState<LoadedArticles | null>(null);
  const trimmedMatch = match.trim();
  const tagKey = tagIds.join(",");
  const key = `${language}|${trimmedMatch}|${tagKey}`;

  useEffect(() => {
    let active = true;

    const timer = setTimeout(async () => {
      const result = await fetchArticles(OWNER_ID, language, {
        match: trimmedMatch,
        tagIds: tagKey === "" ? [] : tagKey.split(","),
        sort: "title_asc",
      });
      if (!active) return;

      setLoaded(
        result.ok
          ? { key, status: "SUCCESS", articles: result.articles }
          : { key, status: "FAILURE", articles: [] },
      );
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [language, trimmedMatch, tagKey, key]);

  if (loaded === null || loaded.key !== key) {
    return { status: "LOADING", articles: [] };
  }

  return { status: loaded.status, articles: loaded.articles };
}
