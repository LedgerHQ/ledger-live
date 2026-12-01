let unlocked = false;
const listeners = new Set<() => void>();

function setUnlocked(next: boolean) {
  if (unlocked === next) return;
  unlocked = next;
  listeners.forEach(listener => listener());
}

export function isDeveloperToolsUnlocked(): boolean {
  return unlocked;
}

export function subscribeToDeveloperToolsAccess(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function unlockDeveloperTools() {
  setUnlocked(true);
}

export function lockDeveloperTools() {
  setUnlocked(false);
}
