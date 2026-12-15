import { abortReason } from "@domain/api-account-data";

export class AccountRefreshTimeoutError extends Error {
  override name = "AccountRefreshTimeoutError";
}

export type Refreshing = <T>(
  signal: AbortSignal | undefined,
  refresh: (signal: AbortSignal) => Promise<T>,
) => Promise<T>;

/** Runs a refresh with the caller's signal, aborted as well once `timeoutMs` has passed when one is given. */
export function createRefreshing(timeoutMs?: number): Refreshing {
  return async (signal, refresh) => {
    if (signal?.aborted) throw abortReason(signal);
    const controller = new AbortController();
    const onCallerAbort = () => controller.abort(signal ? abortReason(signal) : undefined);
    signal?.addEventListener("abort", onCallerAbort, { once: true });
    const timer =
      timeoutMs === undefined
        ? undefined
        : setTimeout(
            () =>
              controller.abort(new AccountRefreshTimeoutError(`Refresh took over ${timeoutMs} ms`)),
            timeoutMs,
          );
    try {
      return await refresh(controller.signal);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onCallerAbort);
    }
  };
}
