import { useSyncExternalStore } from "react";

let unlocked = false;
const listeners = new Set<() => void>();

function setUnlocked(next: boolean) {
  if (unlocked === next) return;
  unlocked = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => unlocked;

export function unlockDeveloperTools() {
  setUnlocked(true);
}

export function lockDeveloperTools() {
  setUnlocked(false);
}

export function useIsDeveloperToolsUnlocked(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
