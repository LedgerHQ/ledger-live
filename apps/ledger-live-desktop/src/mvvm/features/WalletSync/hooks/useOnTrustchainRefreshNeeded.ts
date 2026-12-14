import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector, useStore } from "LLD/hooks/redux";
import { selectHasKeyRingMemberKey, selectKeyRingTreeId } from "@domain/entity-key-ring";
import {
  commitKeyRingTree,
  isKeyRingError,
  resetKeyRingState,
  type KeyRingClient,
  type KeyRingSession,
} from "@features/platform-key-ring";
import { log } from "@ledgerhq/logs";
import { track } from "@shared/analytics";

/**
 * Restores the key tree when the watcher asks for it. A result that arrives after the client was
 * replaced (a flag environment switch) comes from the old backend and is dropped.
 */
export function useOnTrustchainRefreshNeeded(
  client: KeyRingClient,
): (session: KeyRingSession) => Promise<void> {
  const dispatch = useDispatch();
  const store = useStore();
  const hasMemberKey = useSelector(selectHasKeyRingMemberKey);
  const latestClient = useRef(client);
  useEffect(() => {
    latestClient.current = client;
  }, [client]);
  const onTrustchainRefreshNeeded = useCallback(
    async (session: KeyRingSession) => {
      function isClientRetired() {
        return latestClient.current !== client;
      }
      try {
        if (!hasMemberKey) return;
        log("walletsync", "onTrustchainRefreshNeeded " + selectKeyRingTreeId(store.getState()));
        const newTrustchain = await client.restore(session);
        if (isClientRetired()) return;
        dispatch(commitKeyRingTree(newTrustchain));
      } catch (e) {
        if (isClientRetired()) return;
        if (isKeyRingError(e, "member-removed")) {
          dispatch(resetKeyRingState());
          track("ledgersync_deactivated");
        }
      }
    },
    [dispatch, client, hasMemberKey, store],
  );
  return onTrustchainRefreshNeeded;
}
