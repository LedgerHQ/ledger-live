import { useCallback } from "react";
import { acceptKeyRingResult, commitKeyRingTree } from "@features/platform-key-ring";
import { deviceOutcomeOfError, staleKeyRingOutcome } from "../internals/deviceOutcome";
import type { LedgerSyncDeviceOutcome, LedgerSyncMemberRemovalOptions } from "../types";
import { useLedgerSyncDispatch } from "../internals/store";

/**
 * The legacy (non-DIE) removal of another instance: removes it, stores the rotated key tree, then
 * calls `onRemoved`. Resolves the outcome instead of throwing. A key ring reset while it runs drops
 * the key tree: the outcome is a `failed` one, with a `KeyRingMemberRemovedError`, and `onRemoved`
 * is not called. The returned function keeps
 * its identity.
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
      try {
        assertReady?.();
        const tree = await client.removeMember(session, { legacyDeviceId, member, callbacks });
        const isStored = dispatch(acceptKeyRingResult(commitKeyRingTree(tree), session));
        if (!isStored) return staleKeyRingOutcome();
        onRemoved();
        return { type: "done" };
      } catch (error) {
        return deviceOutcomeOfError(error);
      }
    },
    [dispatch],
  );
}
