import { useCallback, useState } from "react";
import { useLocation, useNavigate, type Location } from "react-router";
import type { RecoverState } from "~/renderer/screens/recover/Player";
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
  const location: Location<RecoverState | null> = useLocation();
  const navigate = useNavigate();
  const completion = location.state?.newSeedCompletion;
  const [closed, setClosed] = useState(completion?.syncClosed ?? false);
  const end = useCallback(() => {
    setClosed(true);
    if (!completion) return;
    navigate(location, {
      replace: true,
      state: { ...location.state, newSeedCompletion: { ...completion, syncClosed: true } },
    });
  }, [completion, location, navigate]);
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
