import { useMemo } from "react";
import { useCloudSyncServiceStatus } from "@features/platform-wallet-sync";
import type { LedgerSyncServiceStatus, LedgerSyncServiceStatusOptions } from "../types";
import { errorOf, ledgerSyncApi, selectLedgerSyncOnline, statusArgOf } from "../internals/api";
import { useLedgerSyncSelector } from "../internals/store";
import { useLedgerSyncBackends } from "./useLedgerSyncBackends";

/**
 * The health of the key ring and Cloud Sync backends, for the Ledger Sync settings and the
 * screens that warn when Ledger Sync is down. Each status is fetched on mount, focus and
 * reconnection, and retried 3 times, after 1, 2 and 4 seconds. While the network is down a request
 * waits instead of failing, and the status or error already shown stays. The Cloud Sync backend is
 * the one of `useLedgerSyncBackends`. The app lists `ledgerSyncService()` and `cloudSyncService()`
 * in its store.
 *
 * @example
 * ```ts
 * const { isError, error } = useLedgerSyncServiceStatus({
 *   client: useKeyRingClient(),
 *   enabled: featureWalletSync?.enabled === true,
 * });
 * ```
 */
export function useLedgerSyncServiceStatus({
  client,
  enabled,
}: LedgerSyncServiceStatusOptions): LedgerSyncServiceStatus {
  const { cloudSyncApiBaseUrl } = useLedgerSyncBackends();
  const isOnline = useLedgerSyncSelector(selectLedgerSyncOnline);
  const arg = useMemo(() => statusArgOf(client), [client]);
  keyRingStatusEndpoint.useQuerySubscription(arg, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
    skip: enabled === false,
  });
  // Read apart from the subscription: a skipped query keeps its last data and its failure.
  const keyRing = keyRingStatusEndpoint.useQueryState(arg);
  const cloudSync = useCloudSyncServiceStatus(cloudSyncApiBaseUrl, { enabled });

  // The error stays until a success, through the refetches.
  const keyRingError = errorOf(keyRing.error);
  const keyRingIsLoading =
    keyRingError === null && keyRing.currentData === undefined && keyRing.isFetching && isOnline;
  const error = keyRingError ?? cloudSync.error;
  return {
    error,
    isLoading: keyRingIsLoading || cloudSync.isLoading,
    isError: error !== null,
  };
}

const keyRingStatusEndpoint = ledgerSyncApi.endpoints.getKeyRingServiceStatus;
