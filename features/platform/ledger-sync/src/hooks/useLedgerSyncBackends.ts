import { useMemo } from "react";
import type { LedgerSyncBackends } from "../backends";
import { ledgerSyncBackendsOf } from "../internals/backends";
import { useLedgerSyncDispatch } from "../internals/store";

/**
 * The key ring and Cloud Sync backends of this session, from the app configuration the store was
 * created with. Throws `LedgerSyncBackendsMissingError` when the thunk `extraArgument` of the store
 * holds no valid `ledgerSyncBackendsExtra(...)`.
 *
 * @example
 * ```ts
 * const { keyRingApiBaseUrl, cloudSyncApiBaseUrl } = useLedgerSyncBackends();
 * ```
 */
export function useLedgerSyncBackends(): LedgerSyncBackends {
  const dispatch = useLedgerSyncDispatch();
  return useMemo(
    () => dispatch((_dispatch, _getState, extra: unknown) => ledgerSyncBackendsOf(extra)),
    [dispatch],
  );
}
