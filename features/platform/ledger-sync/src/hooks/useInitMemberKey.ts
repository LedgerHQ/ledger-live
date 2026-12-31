import { useCallback, useEffect } from "react";
import { selectHasKeyRingMemberKey } from "@domain/entity-key-ring";
import { commitKeyRingMemberKey, type KeyRingClient } from "@features/platform-key-ring";
import type { LedgerSyncMemberKeyInit } from "../types";
import {
  useLedgerSyncDispatch,
  useLedgerSyncSelector,
  useLedgerSyncStore,
} from "../internals/store";

/**
 * Gives this instance a member key when it has none, on mount and whenever it loses it.
 *
 * @example
 * ```ts
 * const { hasMemberKey } = useInitMemberKey(client);
 * ```
 */
export function useInitMemberKey(client: KeyRingClient): LedgerSyncMemberKeyInit {
  const dispatch = useLedgerSyncDispatch();
  const store = useLedgerSyncStore();
  const hasMemberKey = useLedgerSyncSelector(selectHasKeyRingMemberKey);

  const generateMemberKey = useCallback(async () => {
    if (!hasMemberKey) {
      const memberKey = await client.createMemberKey();
      // Another call may have stored a key while this one was creating its own: keep that one.
      if (!selectHasKeyRingMemberKey(store.getState())) {
        dispatch(commitKeyRingMemberKey(memberKey));
      }
    }
  }, [hasMemberKey, client, dispatch, store]);

  useEffect(() => {
    void generateMemberKey();
  }, [generateMemberKey]);

  return { hasMemberKey, generateMemberKey };
}
