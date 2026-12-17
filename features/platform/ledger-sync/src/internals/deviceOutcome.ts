import {
  KeyRingMemberRemovedError,
  isUserRefusedOnDevice,
  mapKeyRingErrorToFailure,
} from "@features/platform-key-ring";
import type { LedgerSyncDeviceOutcome } from "../types";

/** The end of a legacy device call that threw: a refusal on the device, or a failure with its reason. */
export function deviceOutcomeOfError(error: unknown): LedgerSyncDeviceOutcome {
  if (isUserRefusedOnDevice(error)) {
    const { error: refusal } = mapKeyRingErrorToFailure(error);
    return { type: "rejected", error: refusal };
  }
  const { reason, error: failure } = mapKeyRingErrorToFailure(error);
  return { type: "failed", reason, error: failure };
}

/**
 * The end of a device call whose result was dropped: the key ring was reset or replaced while it
 * ran, so its key tree belongs to a key ring that is gone. It is a failure of the contract, with
 * the error of a member that is no longer one.
 */
export function staleKeyRingOutcome(): LedgerSyncDeviceOutcome {
  return deviceOutcomeOfError(
    new KeyRingMemberRemovedError("The key ring was reset while the operation was running"),
  );
}
