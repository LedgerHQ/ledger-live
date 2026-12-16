import { useMemo } from "react";
import { useCloudSyncServiceStatus } from "@features/platform-wallet-sync";
import type {
  LedgerSyncServiceState,
  LedgerSyncServiceStatus,
  LedgerSyncServiceStatusOptions,
} from "../types";
import { errorOf, ledgerSyncApi, selectLedgerSyncOnline, statusArgOf } from "../internals/api";
import { useLedgerSyncSelector } from "../internals/store";

/**
 * The health of the key ring and Cloud Sync backends, for the Ledger Sync settings and the
 * screens that warn when Ledger Sync is down. Each status is fetched on mount, focus and
 * reconnection, and retried 3 times, after 1, 2 and 4 seconds. While the network is down a request
 * waits instead of failing, and the status or error already shown stays. The app lists
 * `ledgerSyncService()` and `cloudSyncService()` in its store.
 *
 * `state` tells `disabled`, `checking` (from the first render of an enabled hook, whether the
 * requests run, wait for the network or have not started), `available` and `failed`.
 *
 * @example
 * ```ts
 * const { state, error } = useLedgerSyncServiceStatus({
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
  const arg = useMemo(() => statusArgOf(client), [client]);
  keyRingStatusEndpoint.useQuerySubscription(arg, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
    skip: !enabled,
  });
  // Read apart from the subscription: a skipped query keeps its last data and its failure.
  const keyRing = keyRingStatusEndpoint.useQueryState(arg);
  const cloudSync = useCloudSyncServiceStatus(cloudSyncApiBaseUrl, { enabled });

  // The error stays until a success, through the refetches.
  const keyRingError = errorOf(keyRing.error);
  const hasKeyRingStatus = keyRing.currentData !== undefined;
  const error = keyRingError ?? cloudSync.error;
  const keyRingIsLoading = enabled && keyRingError === null && !hasKeyRingStatus && isOnline;
  return {
    state: stateOf({
      enabled,
      hasError: error !== null,
      isAvailable: hasKeyRingStatus && cloudSync.state === "available",
    }),
    error,
    isLoading: keyRingIsLoading || cloudSync.isLoading,
    isError: error !== null,
  };
}

function stateOf(
  status: Readonly<{ enabled: boolean; hasError: boolean; isAvailable: boolean }>,
): LedgerSyncServiceState {
  if (!status.enabled) return "disabled";
  if (status.hasError) return "failed";
  return status.isAvailable ? "available" : "checking";
}

const keyRingStatusEndpoint = ledgerSyncApi.endpoints.getKeyRingServiceStatus;
