import { isUserRefusedOnDevice, mapKeyRingErrorToFailure } from "@features/platform-key-ring";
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
