import { skipToken } from "@reduxjs/toolkit/query";
import { useCloudSyncServiceStatus } from "@features/platform-wallet-sync";
import type { LedgerSyncServiceStatus, LedgerSyncServiceStatusOptions } from "../types";
import { errorOf, ledgerSyncApi, selectLedgerSyncOnline } from "../internals/api";
import { useLedgerSyncSelector } from "../internals/store";

/**
 * The health of the key ring and Cloud Sync backends, for the Ledger Sync settings and the
 * screens that warn when Ledger Sync is down. Each status is fetched on mount, focus and
 * reconnection, and retried 3 times, after 1, 2 and 4 seconds. The app lists `ledgerSyncService()`
 * and `cloudSyncService()` in its store.
 *
 * @example
 * ```ts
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
  // Offline, the status waits for the network instead of failing.
  keyRingStatusEndpoint.useQuerySubscription(client, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
    skip: enabled === false || !isOnline,
  });
  // Read apart from the subscription: a skipped query keeps its last data and its failure.
  const keyRing = keyRingStatusEndpoint.useQueryState(enabled === false ? skipToken : client);
  const cloudSync = useCloudSyncServiceStatus(cloudSyncApiBaseUrl, { enabled });

  // The error stays until a success, through the refetches.
  const keyRingError = errorOf(keyRing.error);
  const keyRingIsLoading =
    keyRingError === null && keyRing.data === undefined && keyRing.isFetching;
  const error = keyRingError ?? cloudSync.error;
  return {
    error,
    isLoading: keyRingIsLoading || cloudSync.isLoading,
    isError: error !== null,
  };
}

const keyRingStatusEndpoint = ledgerSyncApi.endpoints.getKeyRingServiceStatus;
