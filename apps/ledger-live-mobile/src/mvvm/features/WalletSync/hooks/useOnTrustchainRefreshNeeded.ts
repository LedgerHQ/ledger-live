import { track } from "@shared/analytics";
import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "~/context/hooks";
import {
  classifyKeyRingError,
  commitKeyRingTree,
  resetKeyRingState,
  type KeyRingClient,
  type KeyRingSession,
} from "@features/platform-key-ring";
import { selectHasKeyRingMemberKey, selectKeyRingTreeId } from "@domain/entity-key-ring";
import { log } from "@ledgerhq/logs";
import { AnalyticsEvents } from "LLM/features/WalletSync/Analytics/enums";

/**
 * Restores the key tree when the watcher asks for it. A result or a failure that arrives after the
 * client was replaced (a flag environment switch) comes from the old backend and is dropped.
 */
export function useOnTrustchainRefreshNeeded(
  client: KeyRingClient,
): (session: KeyRingSession) => Promise<void> {
  const dispatch = useDispatch();
  const hasMemberKey = useSelector(selectHasKeyRingMemberKey);
  const treeId = useSelector(selectKeyRingTreeId);
  const latestClient = useRef(client);
  useEffect(() => {
    latestClient.current = client;
  }, [client]);
  const onTrustchainRefreshNeeded = useCallback(
    async (session: KeyRingSession) => {
      // Only this call is guarded: the watcher starts the refresh by itself, with no screen open, and
      // keeps running when a switch of the flag environment replaces the client, so a restore() still
      // in flight returns a tree of the old backend. The user flows (QR pairing, activation, restore,
      // add or remove a member) are not guarded: a pending one finishes on the client it started
      // with, as with the v1 SDK, and only a retry uses the new client.
      function isClientRetired() {
        return latestClient.current !== client;
      }
      try {
        if (!hasMemberKey) return;
        log("walletsync", "onTrustchainRefreshNeeded " + treeId);
        const newTree = await client.restore(session);
        if (isClientRetired()) return;
        dispatch(commitKeyRingTree(newTree));
      } catch (e) {
        if (isClientRetired()) return;
        const category = classifyKeyRingError(e);
        if (category === "member-removed" || category === "not-allowed") {
          dispatch(resetKeyRingState());
          track(AnalyticsEvents.LedgerSyncDeactivated);
        }
      }
    },
    [dispatch, client, hasMemberKey, treeId],
  );
  return onTrustchainRefreshNeeded;
}
