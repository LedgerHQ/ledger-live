import { useCallback } from "react";
import { acceptKeyRingResult, commitKeyRingTree } from "@features/platform-key-ring";
import { deviceOutcomeOfError, staleKeyRingOutcome } from "../internals/deviceOutcome";
import type { LedgerSyncActivationOptions, LedgerSyncDeviceOutcome } from "../types";
import { useLedgerSyncDispatch } from "../internals/store";

/**
 * The legacy (non-DIE) activation: joins the key tree of the device seed, stores it, then calls
 * `onActivated`. Resolves the outcome instead of throwing; the app picks its screen from the
 * failure reason. A key ring reset while it runs drops the key tree: the outcome is a failure and
 * `onActivated` is not called. The returned function keeps its identity.
 *
 * @example
 * ```ts
 * const activate = useLedgerSyncActivation();
 * const outcome = await activate({
 *   client,
 *   session,
 *   legacyDeviceId: device.deviceId,
 *   onActivated: activation => onTrustchainJoined(activation, device),
 * });
 * if (outcome.type === "failed" && outcome.reason === "already-member") showAlreadySecured();
 * ```
 */
export function useLedgerSyncActivation(): (
  options: LedgerSyncActivationOptions,
) => Promise<LedgerSyncDeviceOutcome> {
  const dispatch = useLedgerSyncDispatch();

  return useCallback(
    async ({
      client,
      session,
      legacyDeviceId,
      callbacks,
      allowTreeCreation,
      assertReady,
      onActivated,
    }: LedgerSyncActivationOptions): Promise<LedgerSyncDeviceOutcome> => {
      try {
        assertReady?.();
        const activation = await client.activate(session, {
          legacyDeviceId,
          callbacks,
          ...(allowTreeCreation !== undefined && { allowTreeCreation }),
        });
        const isStored = dispatch(acceptKeyRingResult(commitKeyRingTree(activation.tree), session));
        if (!isStored) return staleKeyRingOutcome();
        onActivated(activation);
        return { type: "done" };
      } catch (error) {
        return deviceOutcomeOfError(error);
      }
    },
    [dispatch],
  );
}
