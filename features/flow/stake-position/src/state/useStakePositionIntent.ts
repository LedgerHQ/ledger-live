import { useEffect, useRef } from "react";
import type { StakePositionExitAction, StakePositionIntent } from "../types";
import type { StakePositionStep, StakePositionStepEvent } from "./stakePositionStepReducer";

type StakePositionIntentArgs = Readonly<{
  intent: StakePositionIntent | undefined;
  /** The details are loaded and the account is synced: what the chain allows is known. */
  isSettled: boolean;
  exitAction: StakePositionExitAction | null;
  step: StakePositionStep;
  dispatchStep: (event: StakePositionStepEvent) => void;
}>;

/**
 * Takes the user to the confirmation of the withdrawal when the caller asked for it and the chain
 * allows it. It applies once: going back to the details must not open the confirmation again.
 */
export function useStakePositionIntent({
  intent,
  isSettled,
  exitAction,
  step,
  dispatchStep,
}: StakePositionIntentArgs) {
  const isApplied = useRef(false);

  useEffect(() => {
    if (isApplied.current || intent !== "withdraw" || !isSettled) return;
    isApplied.current = true;
    if (exitAction === "withdraw" && step.name === "details") {
      dispatchStep({ type: "selectExit", action: "withdraw" });
    }
  }, [dispatchStep, exitAction, intent, isSettled, step.name]);
}
