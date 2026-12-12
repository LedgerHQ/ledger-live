import { skipToken } from "@reduxjs/toolkit/query";
import { useSelector } from "react-redux";
import { cloudSyncStatusApi } from "@domain/api-cloud-sync-status";
import { selectIsCloudSyncOnline } from "@shared/api-services";

/** The name and version of the Cloud Sync backend, as it reports them. */
export type CloudSyncServiceStatusView = Readonly<{ name: string; version: string }>;

/** What `useCloudSyncServiceStatus` returns. */
export type CloudSyncServiceStatusResult = Readonly<{
  /** The last status received, or undefined before the first one. */
  data: CloudSyncServiceStatusView | undefined;
  /** The last failure; it stays until a request succeeds. */
  error: Error | null;
  /** True while the first status is being fetched. */
  isLoading: boolean;
  isError: boolean;
}>;

/**
 * The health of the Cloud Sync backend. Fetched on mount, focus and reconnection, and sent again 3
 * times, after 1, 2 and 4 seconds, when it fails. While the network is down, as the app's
 * `setupListeners` reports it, a request waits instead of failing, retries included, and the status
 * or failure already shown stays. The app registers `cloudSyncService()` of
 * `@shared/api-services` in its store.
 *
 * @example
 * ```ts
 * const { isError, error } = useCloudSyncServiceStatus(cloudSyncApiBaseUrl, {
 *   enabled: featureWalletSync?.enabled === true,
 * });
 * ```
 */
export function useCloudSyncServiceStatus(
  cloudSyncApiBaseUrl: string,
  { enabled = true }: Readonly<{ enabled?: boolean }> = {},
): CloudSyncServiceStatusResult {
  const isOnline = useSelector(selectIsCloudSyncOnline);
  statusEndpoint.useQuerySubscription(cloudSyncApiBaseUrl, {
    skip: !enabled,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  // Read apart from the subscription: a skipped query keeps its last data and its failure.
  const query = statusEndpoint.useQueryState(enabled ? cloudSyncApiBaseUrl : skipToken);

  const error = toError(query.error);
  // An enabled query shows the status of its own url; a disabled one keeps the last it had.
  const status = enabled ? query.currentData : query.data;
  const data = status && { name: status.name, version: status.version };
  return {
    data,
    error,
    // Offline, a request that waits for the network is not a status being fetched.
    isLoading: error === null && data === undefined && query.isFetching && isOnline,
    isError: error !== null,
  };
}

const statusEndpoint = cloudSyncStatusApi.endpoints.getCloudSyncServiceStatus;

type QueryError = ReturnType<typeof statusEndpoint.useQueryState>["error"];

function toError(error: QueryError): Error | null {
  if (error === undefined) return null;
  if ("message" in error) return new Error(error.message ?? "The request failed");
  if ("error" in error) return new Error(error.error);
  return new Error(`The request failed with status ${String(error.status)}`);
}
