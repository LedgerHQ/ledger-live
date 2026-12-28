import { useLayoutEffect, useSyncExternalStore } from "react";

let mounted = 0;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach(listener => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const isOpen = () => mounted > 0;

export const useExecutorDialogOpen = (): boolean => useSyncExternalStore(subscribe, isOpen);

export const ExecutorDialogOpenMarker = () => {
  useLayoutEffect(() => {
    mounted += 1;
    notify();
    return () => {
      mounted -= 1;
      notify();
    };
  }, []);
  return null;
};
