import { useCallback, useEffect, useState } from "react";
import { API_URL, OWNER_ID } from "../environment";
import type { Project } from "../profile/projectsApi";
import type { Language } from "../types";

export type ProjectsStatus = "LOADING" | "SUCCESS" | "FAILURE";

export interface ProjectsState {
  status: ProjectsStatus;
  projects: Project[];
  reload: () => void;
}

export function useOwnerProjects(language: Language): ProjectsState {
  const [state, setState] = useState<{
    status: ProjectsStatus;
    projects: Project[];
  }>({ status: "LOADING", projects: [] });
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchProjects = async () => {
      try {
        const response = await fetch(
          `${API_URL}/users/${OWNER_ID}/portfolio/projects?language=${language}&limit=20&sort=order_asc`,
          { signal: controller.signal, cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error(
            `GET /users/${OWNER_ID}/portfolio/projects failed with ${response.status}`,
          );
        }

        const data = (await response.json()) as { items?: Project[] };
        setState({ status: "SUCCESS", projects: data.items ?? [] });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("!!! Error fetching projects :\n", error);
        setState({ status: "FAILURE", projects: [] });
      }
    };

    void fetchProjects();

    return () => controller.abort();
  }, [language, version]);

  return { ...state, reload };
}
