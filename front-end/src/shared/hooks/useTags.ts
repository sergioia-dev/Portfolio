import { useCallback, useEffect, useState } from "react";
import { API_URL, OWNER_ID } from "../environment";
import type { Tag } from "../types";

export type TagsStatus = "LOADING" | "SUCCESS" | "FAILURE";

export interface TagsState {
  status: TagsStatus;
  tags: Tag[];
  reload: () => void;
}

const TAGS_QUERY = "?docs=true&image=true&filterable=true&limit=30";

export function useOwnerTags(query: string = TAGS_QUERY): TagsState {
  const [state, setState] = useState<{ status: TagsStatus; tags: Tag[] }>({
    status: "LOADING",
    tags: [],
  });
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchTags = async () => {
      try {
        const response = await fetch(
          `${API_URL}/users/${OWNER_ID}/tags${query}`,
          { signal: controller.signal, cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error(`GET /users/${OWNER_ID}/tags failed with ${response.status}`);
        }

        const data = (await response.json()) as { items?: Tag[] };
        setState({ status: "SUCCESS", tags: data.items ?? [] });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("!!! Error fetching tags :\n", error);
        setState({ status: "FAILURE", tags: [] });
      }
    };

    fetchTags();

    return () => controller.abort();
  }, [query, version]);

  return { ...state, reload };
}
