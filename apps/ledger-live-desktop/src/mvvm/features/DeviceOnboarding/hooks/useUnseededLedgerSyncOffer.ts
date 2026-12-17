import { useCallback, useState } from "react";
import { ledgerSyncOfferPhase } from "../utils/ledgerSyncOfferPhase";
import type { LedgerSyncActivation } from "./useLedgerSyncActivation";
import { useOfferSync } from "./useOfferSync";

type UseUnseededLedgerSyncOfferInput = Readonly<{
  /** The machine is on its completed state and the Recover pitch is behind. */
  isSetupDone: boolean;
  isDeviceConnected: boolean;
  activation: LedgerSyncActivation;
}>;

type OfferState = "pending" | "shown" | "closed";

/** Decided once, when the setup is done. Every exit ends the offer and none completes the funnel. */
export function useUnseededLedgerSyncOffer({
  isSetupDone,
  isDeviceConnected,
  activation: { status, start, activationRun },
}: UseUnseededLedgerSyncOfferInput) {
  const isEligible = useOfferSync({ requiresWalletSync: false });
  const [state, setState] = useState<OfferState>("pending");

  if (state === "pending" && isSetupDone)
    setState(isEligible && isDeviceConnected ? "shown" : "closed");

  const end = useCallback(() => setState("closed"), []);

  return {
    isOpen: state === "shown",
    phase: ledgerSyncOfferPhase(status),
    activationRun: state === "shown" ? activationRun : null,
    onActivate: start,
    onSkip: end,
    onQuit: end,
    onContinue: end,
  };
}
