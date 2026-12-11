import type { FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import { CLOUD_SYNC_FIRST_RETRY_DELAY_MS, CLOUD_SYNC_MAX_RETRIES } from "./constants";

/** The HTTP status, including the one `fetchBaseQuery` hides behind `PARSING_ERROR`. */
function httpStatus(error: FetchBaseQueryError): number | undefined {
  if (typeof error.status === "number") return error.status;
  if (error.status === "PARSING_ERROR") return error.originalStatus;
  return undefined;
}

/**
 * Only a query is sent again, never a mutation, as the query library it replaces did. It is sent
 * again only after a failure that may pass: the network or a 5xx. A 4xx would fail the same way.
 */
export function shouldRetryCloudSyncRequest(
  error: FetchBaseQueryError,
  requestType: string,
  attempt: number,
): boolean {
  if (requestType !== "query" || attempt > CLOUD_SYNC_MAX_RETRIES) return false;
  if (error.status === "FETCH_ERROR") return true;
  const status = httpStatus(error);
  return status !== undefined && status >= 500;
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
