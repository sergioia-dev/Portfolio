import { useEffect, useState } from "react";
import { OWNER_ID } from "../environment";
import { fetchArticles } from "../profile/articlesApi";
import type { Article } from "../profile/articlesApi";
import type { Language } from "../types";

export type FeaturedArticlesStatus = "LOADING" | "SUCCESS" | "FAILURE";

export interface FeaturedArticlesState {
  status: FeaturedArticlesStatus;
  articles: Article[];
}

export function useFeaturedArticles(
  language: Language,
  count = 3,
): FeaturedArticlesState {
  const [state, setState] = useState<FeaturedArticlesState>({
    status: "LOADING",
    articles: [],
  });

  useEffect(() => {
    let active = true;

    const load = async () => {
      const result = await fetchArticles(OWNER_ID, language, {
        limit: count,
        sort: "updated_at_desc",
      });
      if (!active) return;

      setState(
        result.ok
          ? { status: "SUCCESS", articles: result.articles }
          : { status: "FAILURE", articles: [] },
      );
    };

    load();

    return () => {
      active = false;
    };
  }, [language, count]);

  return state;
}
