import { useCallback, useEffect, useState } from "react";
import { API_URL, OWNER_ID } from "../environment";
import type { Experience, Language } from "../types";

export type ExperiencesStatus = "LOADING" | "SUCCESS" | "FAILURE";

export interface ExperiencesState {
  status: ExperiencesStatus;
  experiences: Experience[];
  reload: () => void;
}

export function useOwnerExperiences(language: Language): ExperiencesState {
  const [state, setState] = useState<{
    status: ExperiencesStatus;
    experiences: Experience[];
  }>({ status: "LOADING", experiences: [] });
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchExperiences = async () => {
      try {
        const response = await fetch(
          `${API_URL}/users/${OWNER_ID}/portfolio/experiences?language=${language}&sort=start_date_desc&limit=20`,
          { signal: controller.signal, cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error(
            `GET /users/${OWNER_ID}/portfolio/experiences failed with ${response.status}`,
          );
        }

        const data = (await response.json()) as { items?: Experience[] };
        setState({ status: "SUCCESS", experiences: data.items ?? [] });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("!!! Error fetching experiences :\n", error);
        setState({ status: "FAILURE", experiences: [] });
      }
    };

    void fetchExperiences();

    return () => controller.abort();
  }, [language, version]);

  return { ...state, reload };
}
