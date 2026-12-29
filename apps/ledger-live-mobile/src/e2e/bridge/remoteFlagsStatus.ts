import type { RemoteFlagsStatus } from "@ledgerhq/live-e2e-shared/bridge/types";

export type RemoteFlagsSource = {
  /** Whether the first remote-flag fetch has settled, successfully or not. */
  isReady: () => boolean;
  subscribe: (listener: () => void) => () => void;
  hasFetched: () => boolean;
};

/** Waits up to `capMs` for the first remote-flag fetch to settle, then reports how it ended. */
export async function waitForRemoteFlagsStatus(
  source: RemoteFlagsSource,
  capMs: number,
): Promise<RemoteFlagsStatus> {
  await whenReady(source, capMs);
  if (!source.isReady()) return "pending";
  return source.hasFetched() ? "fetched" : "failed";
}

function whenReady({ isReady, subscribe }: RemoteFlagsSource, capMs: number): Promise<void> {
  if (isReady()) return Promise.resolve();
  return new Promise(resolve => {
    const settle = () => {
      clearTimeout(timer);
      unsubscribe();
      resolve();
    };
    const timer = setTimeout(settle, capMs);
    const unsubscribe = subscribe(() => {
      if (isReady()) settle();
    });
  });
}
