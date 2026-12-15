import { useEffect, useRef } from "react";
import type { StakePositionExitAction, StakePositionIntent } from "../types";
import type { StakePositionStep, StakePositionStepEvent } from "./stakePositionStepReducer";

type StakePositionIntentArgs = Readonly<{
  intent: StakePositionIntent | undefined;
  /** The details are loaded: the position the account holds is shown. */
  isReady: boolean;
  /** The account is synced too: what the chain allows is known. */
  isSettled: boolean;
  exitAction: StakePositionExitAction | null;
  step: StakePositionStep;
  dispatchStep: (event: StakePositionStepEvent) => void;
  /** Called once the intent applied (or could not): the request must not offer it again. */
  onApplied: () => void;
}>;

/**
 * Takes the user to the confirmation of the exit the caller asked for when the chain allows it. An
 * exit the account already allows opens at once, the confirmation waits for the sync before it
 * can sign; one it does not allow yet is refused only once the sync is over. It applies once:
 * going back to the details must not open the confirmation again.
 */
export function useStakePositionIntent({
  intent,
  isReady,
  isSettled,
  exitAction,
  step,
  dispatchStep,
  onApplied,
}: StakePositionIntentArgs) {
  const isApplied = useRef(false);

  useEffect(() => {
    if (isApplied.current || intent === undefined || !isReady) return;
    const isAllowed = exitAction === intent;
    if (!isAllowed && !isSettled) return;
    isApplied.current = true;
    onApplied();
    if (isAllowed && step.name === "details") dispatchStep({ type: "selectExit", action: intent });
  }, [dispatchStep, exitAction, intent, isReady, isSettled, onApplied, step.name]);
}
