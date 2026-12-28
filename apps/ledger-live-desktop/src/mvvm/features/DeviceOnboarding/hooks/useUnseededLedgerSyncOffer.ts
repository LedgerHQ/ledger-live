import { useCallback, useState } from "react";
import { ledgerSyncOfferPhase } from "../utils/ledgerSyncOfferPhase";
import type { LedgerSyncActivation } from "./useLedgerSyncActivation";

type UseUnseededLedgerSyncOfferInput = Readonly<{
  isOffered: boolean;
  activation: LedgerSyncActivation;
}>;

/** Closing the offer shows the success screen. It does not end onboarding. */
export function useUnseededLedgerSyncOffer({
  isOffered,
  activation: { status, start, activationRun },
}: UseUnseededLedgerSyncOfferInput) {
  const [closed, setClosed] = useState(false);
  const end = useCallback(() => setClosed(true), []);
  const isOpen = isOffered && !closed;

  return {
    isOpen,
    phase: ledgerSyncOfferPhase(status),
    activationRun: isOpen ? activationRun : null,
    onActivate: start,
    onSkip: end,
    onQuit: end,
    onContinue: end,
  };
}
