import { useCallback, useEffect, useMemo, useRef } from "react";
import { selectHasKeyRingMemberKey, selectKeyRingTreeId } from "@domain/entity-key-ring";
import type {
  KeyRingClient,
  KeyRingErrorCategory,
  KeyRingSession,
} from "@features/platform-key-ring";
import { log } from "@ledgerhq/logs";
import type { KeyRingRefreshOptions } from "../types";
import { createRestoreContext, restoreForRefresh } from "../internals/restore";
import {
  useLedgerSyncDispatch,
  useLedgerSyncSelector,
  useLedgerSyncStore,
} from "../internals/store";

/**
 * The `onRefreshNeeded` port of the wallet sync watcher: restores the key tree after a rotation by
 * another instance, once and without retry, through the restore the error recovery shares: a
 * restore of the same key ring in flight is joined, and a result that a newer restore, a key ring
 * change or a client the hook was given since (another backend) left behind is dropped. A restore
 * failing with one of `resetOnCategories` resets Ledger Sync and tracks `ledgersync_deactivated`;
 * any other failure is ignored. Does nothing without a member key. While the network is down the
 * restore waits for it.
 *
 * @example
 * ```ts
 * const onRefreshNeeded = useOnKeyRingRefreshNeeded(keyRing, {
 *   resetOnCategories: ["member-removed"],
 *   readTreeIdAt: "call",
 * });
 * ```
 */
export function useOnKeyRingRefreshNeeded(
  client: KeyRingClient,
  { resetOnCategories, readTreeIdAt }: KeyRingRefreshOptions,
): (session: KeyRingSession) => Promise<void> {
  const dispatch = useLedgerSyncDispatch();
  const store = useLedgerSyncStore();
  const hasMemberKey = useLedgerSyncSelector(selectHasKeyRingMemberKey);
  const renderTreeId = useLedgerSyncSelector(
    readTreeIdAt === "render" ? selectKeyRingTreeId : selectNoTreeId,
  );
  // A key, so a new array with the same categories keeps the handler.
  const resetCategoriesKey = resetOnCategories.join(",");
  const resetCategories = useMemo(
    () => new Set(resetCategoriesKey.split(",") as KeyRingErrorCategory[]),
    [resetCategoriesKey],
  );
  const latestClient = useRef(client);
  useEffect(() => {
    latestClient.current = client;
  }, [client]);

  return useCallback(
    async (session: KeyRingSession) => {
      if (!hasMemberKey) return;
      const treeId =
        readTreeIdAt === "render" ? renderTreeId : selectKeyRingTreeId(store.getState());
      log("walletsync", "onTrustchainRefreshNeeded " + treeId);
      await restoreForRefresh(
        createRestoreContext(store, dispatch),
        client,
        session,
        resetCategories,
        () => latestClient.current !== client,
      );
    },
    [dispatch, client, hasMemberKey, store, readTreeIdAt, renderTreeId, resetCategories],
  );
}

function selectNoTreeId(): null {
  return null;
}
