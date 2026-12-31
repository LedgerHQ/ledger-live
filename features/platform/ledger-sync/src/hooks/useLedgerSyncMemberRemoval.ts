import { useCallback } from "react";
import { commitKeyRingTree } from "@features/platform-key-ring";
import { deviceOutcomeOfError } from "../internals/deviceOutcome";
import type { LedgerSyncDeviceOutcome, LedgerSyncMemberRemovalOptions } from "../types";
import {
  acceptLedgerSyncResult,
  isLedgerSyncOperationSuperseded,
  startLedgerSyncOperation,
} from "../internals/operation";
import { useLedgerSyncDispatch, useLedgerSyncStore } from "../internals/store";

/**
 * The legacy (non-DIE) removal of another instance: removes it, stores the rotated key tree, then
 * calls `onRemoved`. Resolves the outcome instead of throwing. A key ring reset, or another key
 * tree stored, while it runs drops its result, key tree or failure: the outcome is `dropped`, not a
 * failure, and `onRemoved` is not called. An error thrown by `onRemoved` is a `failed` outcome,
 * apart from the failures of the device call. The returned function keeps its identity.
 *
 * @example
 * ```ts
 * const removeMember = useLedgerSyncMemberRemoval();
 * const outcome = await removeMember({
 *   client,
 *   session,
 *   member,
 *   legacyDeviceId: device.deviceId,
 *   assertReady: () => assertKeyRingMember(session),
 *   onRemoved: () => navigation.navigate(ScreenName.WalletSyncManageInstancesSuccess, { member }),
 * });
 * ```
 */
export function useLedgerSyncMemberRemoval(): (
  options: LedgerSyncMemberRemovalOptions,
) => Promise<LedgerSyncDeviceOutcome> {
  const dispatch = useLedgerSyncDispatch();
  const store = useLedgerSyncStore();

  return useCallback(
    async ({
      client,
      session,
      member,
      legacyDeviceId,
      callbacks,
      assertReady,
      onRemoved,
    }: LedgerSyncMemberRemovalOptions): Promise<LedgerSyncDeviceOutcome> => {
      // The key ring the call belongs to: its result, a key tree or a failure, is dropped once the
      // key ring changed.
      const operation = startLedgerSyncOperation(store.getState(), session);
      let tree: Awaited<ReturnType<typeof client.removeMember>>;
      try {
        assertReady?.();
        tree = await client.removeMember(session, { legacyDeviceId, member, callbacks });
      } catch (error) {
        if (isLedgerSyncOperationSuperseded(store.getState(), operation))
          return { type: "dropped" };
        return deviceOutcomeOfError(error);
      }
      if (!dispatch(acceptLedgerSyncResult(commitKeyRingTree(tree), operation))) {
        return { type: "dropped" };
      }
      try {
        onRemoved();
      } catch (error) {
        return deviceOutcomeOfError(error);
      }
      return { type: "done" };
    },
    [dispatch, store],
  );
}
