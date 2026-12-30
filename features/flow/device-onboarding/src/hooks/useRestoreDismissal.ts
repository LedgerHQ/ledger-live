import { useCallback, useState } from "react";
import { OnboardingStep } from "@features/platform-device-onboarding";
import { restoreChoiceState, restoreRecoverState } from "../logic/unseededSetup";

export type RestoreDismissal = Readonly<{
  dismissed: boolean;
  dismiss: () => void;
  /** The state the screen shows: the restore choice once the Recover restore screen is closed. */
  visibleState: string | null;
}>;

/**
 * Closing the Recover restore screen, or a host that has none, shows the restore choice while the
 * machine stays on Recover. The deviceOnboarding `recover` param never reaches this: it only gates
 * the Recover pitch after a new seed.
 */
export function useRestoreDismissal(
  machineState: string | null,
  recoverRestoreAvailable = true,
  currentSetupStep?: OnboardingStep | null,
): RestoreDismissal {
  const [dismissed, setDismissed] = useState(false);
  const dismiss = useCallback(() => setDismissed(true), []);
  const stillOnRecover =
    machineState === restoreRecoverState || currentSetupStep === OnboardingStep.RecoverRestore;
  if (dismissed && !stillOnRecover) setDismissed(false);
  const showsChoice =
    (dismissed || !recoverRestoreAvailable) && machineState === restoreRecoverState;
  return { dismissed, dismiss, visibleState: showsChoice ? restoreChoiceState : machineState };
}
