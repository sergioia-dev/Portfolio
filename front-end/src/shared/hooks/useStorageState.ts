import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

export function useStorageState<T extends string>(
  key: string,
  initialState: T,
): readonly [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(
    () => (localStorage.getItem(key) as T | null) ?? initialState,
  );

  useEffect(() => {
    localStorage.setItem(key, value);
  }, [value, key]);

  return [value, setValue] as const;
}
