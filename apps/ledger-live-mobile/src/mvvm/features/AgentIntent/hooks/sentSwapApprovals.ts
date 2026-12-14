import { useCallback, useSyncExternalStore } from "react";
import type { SentSwapApproval } from "@features/platform-agent-intent/swap";

const sentApprovals = new Map<string, SentSwapApproval>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function recordSentSwapApproval(key: string, approval: SentSwapApproval): void {
  sentApprovals.set(key, approval);
  listeners.forEach(listener => listener());
}

export function useSentSwapApproval(key: string | undefined): SentSwapApproval | undefined {
  const read = useCallback(() => (key ? sentApprovals.get(key) : undefined), [key]);
  return useSyncExternalStore(subscribe, read);
}
