import { useCallback, useEffect, useState } from "react";
import { API_URL, OWNER_ID } from "../environment";
import type { Certification } from "../profile/certificationsApi";
import type { Language } from "../types";

export type CertificationsStatus = "LOADING" | "SUCCESS" | "FAILURE";

export interface CertificationsState {
  status: CertificationsStatus;
  certifications: Certification[];
  reload: () => void;
}

export function useOwnerCertifications(
  language: Language,
): CertificationsState {
  const [state, setState] = useState<{
    status: CertificationsStatus;
    certifications: Certification[];
  }>({ status: "LOADING", certifications: [] });
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchCertifications = async () => {
      try {
        const response = await fetch(
          `${API_URL}/users/${OWNER_ID}/portfolio/certifications?language=${language}&limit=20`,
          { signal: controller.signal, cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error(
            `GET /users/${OWNER_ID}/portfolio/certifications failed with ${response.status}`,
          );
        }

        const data = (await response.json()) as { items?: Certification[] };
        setState({ status: "SUCCESS", certifications: data.items ?? [] });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("!!! Error fetching certifications :\n", error);
        setState({ status: "FAILURE", certifications: [] });
      }
    };

    void fetchCertifications();

    return () => controller.abort();
  }, [language, version]);

  return { ...state, reload };
}
