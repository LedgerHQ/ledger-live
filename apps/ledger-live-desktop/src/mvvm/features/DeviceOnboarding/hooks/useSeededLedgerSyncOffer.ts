import { ledgerSyncOfferPhase } from "../utils/ledgerSyncOfferPhase";
import type { LedgerSyncActivation } from "./useLedgerSyncActivation";

type UseSeededLedgerSyncOfferInput = Readonly<{
  /** The machine left the checks for its `syncOffer` exit: it decided the offer, the host only shows it. */
  isOffered: boolean;
  /** Every exit of the offer ends the funnel the way a funnel without an offer ends. */
  onFinish: () => void;
  activation: LedgerSyncActivation;
}>;

export function useSeededLedgerSyncOffer({
  isOffered,
  onFinish,
  activation: { status, start, activationRun },
}: UseSeededLedgerSyncOfferInput) {
  return {
    isOpen: isOffered,
    phase: ledgerSyncOfferPhase(status),
    activationRun: isOffered ? activationRun : null,
    onActivate: start,
    onSkip: onFinish,
    onQuit: onFinish,
    onContinue: onFinish,
  };
}
