import { useCallback, useState } from "react";
import type { SyncOfferPhase } from "@features/flow-device-onboarding/web";
import {
  useLedgerSyncActivation,
  type LedgerSyncActivationStatus,
} from "./useLedgerSyncActivation";
import { useOfferSync } from "./useOfferSync";

type UseUnseededLedgerSyncOfferInput = Readonly<{
  /** The machine is on its completed state and the Recover pitch is behind. */
  isSetupDone: boolean;
  isDeviceConnected: boolean;
}>;

type OfferState = "pending" | "shown" | "closed";

const phaseByStatus: Record<LedgerSyncActivationStatus, SyncOfferPhase> = {
  idle: "offer",
  running: "offer",
  abandoned: "offer",
  synchronizing: "synchronizing",
  success: "success",
};

/** Decided once, when the setup is done. Every exit ends the offer and none completes the funnel. */
export function useUnseededLedgerSyncOffer({
  isSetupDone,
  isDeviceConnected,
}: UseUnseededLedgerSyncOfferInput) {
  const isEligible = useOfferSync({ requiresWalletSync: false });
  const { status, start, activationRun } = useLedgerSyncActivation();
  const [state, setState] = useState<OfferState>("pending");

  if (state === "pending" && isSetupDone)
    setState(isEligible && isDeviceConnected ? "shown" : "closed");

  const end = useCallback(() => setState("closed"), []);

  return {
    isOpen: state === "shown",
    phase: phaseByStatus[status],
    activationRun: state === "shown" ? activationRun : null,
    onActivate: start,
    onSkip: end,
    onQuit: end,
    onContinue: end,
  };
}
