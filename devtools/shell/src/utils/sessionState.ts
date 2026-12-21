import { useCallback, useState } from "react";

/** A value kept for the app session: every component that reads it after a change starts from it. */
export function createSessionState<T>(initial: T) {
  let valueOfSession = initial;

  function useSessionState() {
    const [value, setValue] = useState(valueOfSession);
    const changeValue = useCallback((next: T) => {
      valueOfSession = next;
      setValue(next);
    }, []);
    return [value, changeValue] as const;
  }

  return {
    useSessionState,
    read: () => valueOfSession,
    reset: () => {
      valueOfSession = initial;
    },
  };
}
