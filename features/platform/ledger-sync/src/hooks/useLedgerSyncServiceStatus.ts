import type { LedgerSyncServiceStatus, LedgerSyncServiceStatusOptions } from "../types";
import { errorOf, ledgerSyncEndpoints, selectLedgerSyncOnline } from "../internals/api";
import { useLedgerSyncSelector } from "../internals/store";

/**
 * The health of the key ring and Cloud Sync backends, for the Ledger Sync settings and the
 * screens that warn when Ledger Sync is down. Each status is fetched on mount, focus and
 * reconnection, and retried 3 times.
 *
 * @example
 * ```ts
 * const { cloudSyncApiBaseUrl } = useLedgerSyncBackends();
 * const { isError, error } = useLedgerSyncServiceStatus({
 *   client: useKeyRingClient(),
 *   cloudSyncApiBaseUrl,
 *   enabled: featureWalletSync?.enabled === true,
 * });
 * ```
 */
export function useLedgerSyncServiceStatus({
  client,
  cloudSyncApiBaseUrl,
  enabled,
}: LedgerSyncServiceStatusOptions): LedgerSyncServiceStatus {
  const isOnline = useLedgerSyncSelector(selectLedgerSyncOnline);
  // Offline, the statuses wait for the network instead of failing.
  const options = { ...STATUS_REFETCH, skip: enabled === false || !isOnline };
  const statuses = [
    ledgerSyncEndpoints.endpoints.getKeyRingServiceStatus.useQuery(client, options),
    ledgerSyncEndpoints.endpoints.getCloudSyncServiceStatus.useQuery(cloudSyncApiBaseUrl, options),
  ].map(status => {
    // The error stays until a success, through the refetches.
    const error = errorOf(status.error);
    return { error, isLoading: error === null && status.data === undefined && status.isFetching };
  });
  const error = statuses.find(status => status.error !== null)?.error ?? null;
  return {
    error,
    isLoading: statuses.some(status => status.isLoading),
    isError: error !== null,
  };
}

const STATUS_REFETCH = {
  refetchOnMountOrArgChange: true,
  refetchOnFocus: true,
  refetchOnReconnect: true,
} as const;
