import { useMemo, useSyncExternalStore } from "react";

function createClock(isActive: boolean, intervalMs: number) {
  let now = Date.now();

  return {
    getSnapshot: () => now,
    subscribe: (onChange: () => void) => {
      if (!isActive) return () => {};
      now = Date.now();
      const timer = setInterval(() => {
        now = Date.now();
        onChange();
      }, intervalMs);
      return () => clearInterval(timer);
    },
  };
}

/** The current time, up to date as soon as `isActive` and refreshed every `intervalMs` after. */
export function useNow(isActive: boolean, intervalMs: number): number {
  const clock = useMemo(() => createClock(isActive, intervalMs), [isActive, intervalMs]);
  return useSyncExternalStore(clock.subscribe, clock.getSnapshot, clock.getSnapshot);
}
