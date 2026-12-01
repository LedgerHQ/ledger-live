import type { ZcashContext } from "../config";
import { zainoEndpoint } from "../constants";
import type { ShieldedSyncResult } from "../network/types";
import { getZCashClient } from "./engineClient";

export type ScanShieldedRequest = {
  viewingKey: string;
  startBlockHeight: number;
  maxBatchSize?: number;
  knownNullifiers?: string[];
  signal?: AbortSignal;
};

/**
 * Streams shielded scan chunks from the configured native engine (in-process
 * or Electron UtilityProcess IPC via `getZCashClient`), yielding one
 * `ShieldedSyncResult` per batch so the account layer can persist state after
 * each chunk and cancel between chunks via `signal`.
 */
export async function* scanShielded(
  context: ZcashContext,
  currencyId: string,
  request: ScanShieldedRequest,
): AsyncGenerator<ShieldedSyncResult> {
  if (request.signal?.aborted) return;

  const { zaino } = await context.config(currencyId);
  const client = await getZCashClient(zainoEndpoint(zaino.url, currencyId));
  const maxBatchSize = request.maxBatchSize ?? zaino.batchSize ?? 10_000;

  const queue: ShieldedSyncResult[] = [];
  let done = false;
  let failure: unknown = undefined;
  let wake: (() => void) | null = null;

  const notify = () => {
    const fn = wake;
    wake = null;
    fn?.();
  };

  const subscription = client
    .syncShielded({
      startBlockHeight: request.startBlockHeight,
      viewingKey: request.viewingKey,
      maxBatchSize,
      ...(request.knownNullifiers ? { knownNullifiers: request.knownNullifiers } : {}),
    })
    .subscribe({
      next: chunk => {
        queue.push(chunk);
        notify();
      },
      error: err => {
        failure = err;
        done = true;
        notify();
      },
      complete: () => {
        done = true;
        notify();
      },
    });

  const onAbort = () => {
    subscription.unsubscribe();
    done = true;
    notify();
  };

  request.signal?.addEventListener("abort", onAbort, { once: true });

  try {
    while (true) {
      while (queue.length > 0) {
        if (request.signal?.aborted) return;
        const item = queue.shift();
        if (item !== undefined) yield item;
      }
      if (failure !== undefined) throw failure;
      if (done || request.signal?.aborted) return;
      await new Promise<void>(resolve => {
        wake = resolve;
      });
    }
  } finally {
    request.signal?.removeEventListener("abort", onAbort);
    subscription.unsubscribe();
  }
}

export async function deriveShieldedAddress(
  context: ZcashContext,
  currencyId: string,
  viewingKey: string,
): Promise<string> {
  const { zaino } = await context.config(currencyId);
  const client = await getZCashClient(zainoEndpoint(zaino.url, currencyId));
  return client.deriveShieldedAddress(viewingKey);
}

export async function getShieldedChainTip(
  context: ZcashContext,
  currencyId: string,
): Promise<number> {
  const { zaino } = await context.config(currencyId);
  const client = await getZCashClient(zainoEndpoint(zaino.url, currencyId));
  return client.getChainTip();
}
