import { useCallback, useEffect, useState } from "react";
import { API_URL, OWNER_ID } from "../environment";
import type { Contribution } from "../profile/contributionsApi";
import type { Language } from "../types";

export type ContributionsStatus = "LOADING" | "SUCCESS" | "FAILURE";

export interface ContributionsState {
  status: ContributionsStatus;
  contributions: Contribution[];
  reload: () => void;
}

export function useOwnerContributions(language: Language): ContributionsState {
  const [state, setState] = useState<{
    status: ContributionsStatus;
    contributions: Contribution[];
  }>({ status: "LOADING", contributions: [] });
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchContributions = async () => {
      try {
        const response = await fetch(
          `${API_URL}/users/${OWNER_ID}/portfolio/contributions?language=${language}&limit=20&sort=title_asc`,
          { signal: controller.signal, cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error(
            `GET /users/${OWNER_ID}/portfolio/contributions failed with ${response.status}`,
          );
        }

        const data = (await response.json()) as { items?: Contribution[] };
        setState({ status: "SUCCESS", contributions: data.items ?? [] });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("!!! Error fetching contributions :\n", error);
        setState({ status: "FAILURE", contributions: [] });
      }
    };

    void fetchContributions();

    return () => controller.abort();
  }, [language, version]);

  return { ...state, reload };
}
