import { useCallback } from "react";
import { commitKeyRingTree } from "@features/platform-key-ring";
import { deviceOutcomeOfError } from "../internals/deviceOutcome";
import type { LedgerSyncActivationOptions, LedgerSyncDeviceOutcome } from "../types";
import {
  acceptLedgerSyncResult,
  isLedgerSyncOperationSuperseded,
  startLedgerSyncOperation,
} from "../internals/operation";
import { useLedgerSyncDispatch, useLedgerSyncStore } from "../internals/store";

/**
 * The legacy (non-DIE) activation: joins the key tree of the device seed, stores it, then calls
 * `onActivated`. Resolves the outcome instead of throwing; the app picks its screen from the
 * failure reason. A key ring reset, or another key tree stored, while it runs drops its result, key tree or
 * failure: the outcome is `dropped`, not a failure, and `onActivated` is not called. An error
 * thrown by `onActivated` is a `failed` outcome, apart from the failures of the device call. The returned function keeps its identity.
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
  const store = useLedgerSyncStore();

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
      // The key ring the call belongs to: its result, a key tree or a failure, is dropped once the
      // key ring changed.
      const operation = startLedgerSyncOperation(store.getState(), session);
      let activation: Awaited<ReturnType<typeof client.activate>>;
      try {
        assertReady?.();
        activation = await client.activate(session, {
          legacyDeviceId,
          callbacks,
          allowTreeCreation,
        });
      } catch (error) {
        if (isLedgerSyncOperationSuperseded(store.getState(), operation))
          return { type: "dropped" };
        return deviceOutcomeOfError(error);
      }
      if (!dispatch(acceptLedgerSyncResult(commitKeyRingTree(activation.tree), operation))) {
        return { type: "dropped" };
      }
      try {
        onActivated(activation);
      } catch (error) {
        return deviceOutcomeOfError(error);
      }
      return { type: "done" };
    },
    [dispatch, store],
  );
}
