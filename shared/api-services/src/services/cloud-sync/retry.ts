import { CLOUD_SYNC_FIRST_RETRY_DELAY_MS, CLOUD_SYNC_MAX_RETRIES } from "./constants";

/**
 * A query is sent again after any failure, up to 3 times, as the query library it replaces did by
 * default. A mutation never is.
 */
export function shouldRetryCloudSyncRequest(requestType: string, attempt: number): boolean {
  return requestType === "query" && attempt <= CLOUD_SYNC_MAX_RETRIES;
}

/**
 * Waits 1, 2 then 4 seconds. `attempt` starts at 1 on the first retry, and the request `signal`
 * ends the wait when the request is aborted.
 */
export function cloudSyncBackoff(
  attempt: number,
  _maxRetries: number,
  signal?: AbortSignal,
): Promise<void> {
  const delayMs = CLOUD_SYNC_FIRST_RETRY_DELAY_MS * 2 ** (attempt - 1);
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Aborted"));
      return;
    }
    const onAbort = () => {
      clearTimeout(timeoutId);
      reject(new Error("Aborted"));
    };
    const timeoutId = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, delayMs);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
