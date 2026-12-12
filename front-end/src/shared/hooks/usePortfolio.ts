import { useCallback, useEffect, useState } from "react";
import { API_URL, OWNER_ID } from "../environment";
import type { Article } from "../profile/articlesApi";
import type { Certification } from "../profile/certificationsApi";
import type { Contribution } from "../profile/contributionsApi";
import type { Project } from "../profile/projectsApi";
import type { Experience, Language, Tag, User } from "../types";

export type PortfolioStatus = "LOADING" | "SUCCESS" | "FAILURE";

export interface PortfolioState {
  status: PortfolioStatus;
  user: User | null;
  tags: Tag[];
  experiences: Experience[];
  projects: Project[];
  contributions: Contribution[];
  certifications: Certification[];
  articles: Article[];
  reload: () => void;
}

type PortfolioData = Omit<PortfolioState, "status" | "reload">;

const EMPTY: PortfolioData = {
  user: null,
  tags: [],
  experiences: [],
  projects: [],
  contributions: [],
  certifications: [],
  articles: [],
};

const cache = new Map<Language, PortfolioData>();

function otherLanguage(language: Language): Language {
  return language === "EN" ? "ES" : "EN";
}

export function useOwnerPortfolio(language: Language): PortfolioState {
  const [state, setState] = useState<{ status: PortfolioStatus } & PortfolioData>(() => {
    const cached = cache.get(language);
    return cached ? { status: "SUCCESS", ...cached } : { status: "LOADING", ...EMPTY };
  });
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => {
    cache.clear();
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const cached = cache.get(language);
    const prefetchLanguage = otherLanguage(language);

    const fetchPortfolio = async (target: Language): Promise<PortfolioData> => {
      const response = await fetch(
        `${API_URL}/users/${OWNER_ID}/portfolio?language=${target}`,
        { signal: controller.signal, cache: "no-store" },
      );

      if (!response.ok) {
        throw new Error(`GET /users/${OWNER_ID}/portfolio failed with ${response.status}`);
      }

      const data = (await response.json()) as Partial<PortfolioData>;
      return {
        user: data.user ?? null,
        tags: data.tags ?? [],
        experiences: data.experiences ?? [],
        projects: data.projects ?? [],
        contributions: data.contributions ?? [],
        certifications: data.certifications ?? [],
        articles: data.articles ?? [],
      };
    };

    const load = async () => {
      if (cached) {
        setState({ status: "SUCCESS", ...cached });
        return;
      }

      setState({ status: "LOADING", ...EMPTY });

      if (!cache.has(prefetchLanguage)) {
        fetchPortfolio(prefetchLanguage)
          .then((data) => {
            cache.set(prefetchLanguage, data);
          })
          .catch(() => {});
      }

      try {
        const data = await fetchPortfolio(language);
        cache.set(language, data);
        setState({ status: "SUCCESS", ...data });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("!!! Error fetching portfolio :\n", error);
        setState({ status: "FAILURE", ...EMPTY });
      }
    };

    load();

    return () => controller.abort();
  }, [language, version]);

  return { ...state, reload };
}
