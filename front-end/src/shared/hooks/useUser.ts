import { useEffect, useState } from "react";
import { API_URL, OWNER_ID } from "../environment";
import type { User } from "../types";

export type UserStatus = "LOADING" | "SUCCESS" | "FAILURE";

export interface UserState {
  status: UserStatus;
  user: User | null;
}

export function useUser(): UserState {
  const [state, setState] = useState<UserState>({
    status: "LOADING",
    user: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    const fetchUser = async () => {
      try {
        const response = await fetch(`${API_URL}/users/${OWNER_ID}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`GET /users/${OWNER_ID} failed with ${response.status}`);
        }

        const user = (await response.json()) as User;
        setState({ status: "SUCCESS", user });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("!!! Error fetching user :\n", error);
        setState({ status: "FAILURE", user: null });
      }
    };

    fetchUser();

    return () => controller.abort();
  }, []);

  return state;
}
