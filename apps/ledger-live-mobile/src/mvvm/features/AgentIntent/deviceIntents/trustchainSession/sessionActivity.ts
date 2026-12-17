import { useSyncExternalStore } from "react";

export type TrustchainSessionActivity =
  | "removing-account-access"
  | "connecting-ledger-sync"
  | "connecting-agent-intent"
  | "registering-agent";

export type TrustchainSessionActivityStore = Readonly<{
  current: () => TrustchainSessionActivity | undefined;
  show: (activity: TrustchainSessionActivity | undefined) => void;
  subscribe: (onChange: () => void) => () => void;
}>;

export function createTrustchainSessionActivityStore(): TrustchainSessionActivityStore {
  let activity: TrustchainSessionActivity | undefined;
  const listeners = new Set<() => void>();
  return {
    current: () => activity,
    show: next => {
      activity = next;
      listeners.forEach(onChange => onChange());
    },
    subscribe: onChange => {
      listeners.add(onChange);
      return () => {
        listeners.delete(onChange);
      };
    },
  };
}

export function useTrustchainSessionActivity(
  store: TrustchainSessionActivityStore,
): TrustchainSessionActivity | undefined {
  return useSyncExternalStore(store.subscribe, store.current);
}
