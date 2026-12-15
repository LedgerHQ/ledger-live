import { useCallback, useRef, useState } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useDispatch } from "LLD/hooks/redux";
import { setHasBeenUpsoldRecover } from "~/renderer/actions/settings";
import { completeSeededOnboarding } from "../utils/completeSeededOnboarding";
import { useCompletionLanding } from "./useCompletionLanding";

type Input = Readonly<{
  device: Device | null;
  wasReadOnlyAtEntry: boolean;
  /** True once the user has seen the Recover pitch: the landing then offers no second upsell. */
  sawRecoverPitch: boolean;
  trackUnseededDone: () => void;
}>;

/** The one way out of an unseeded funnel: the event, the completion, then the landing. */
export function useUnseededSuccessFinish({
  device,
  wasReadOnlyAtEntry,
  sawRecoverPitch,
  trackUnseededDone,
}: Input): () => void {
  const dispatch = useDispatch();
  const finishedRef = useRef(false);
  const [hasCompleted, setHasCompleted] = useState(false);

  useCompletionLanding({ hasCompleted, wasReadOnlyAtEntry });

  return useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    trackUnseededDone();
    completeSeededOnboarding({
      dispatch,
      device,
      wasReadOnlyAtEntry,
      setsOnboardingUseCase: false,
    });
    if (sawRecoverPitch) dispatch(setHasBeenUpsoldRecover(true));
    setHasCompleted(true);
  }, [device, dispatch, sawRecoverPitch, trackUnseededDone, wasReadOnlyAtEntry]);
}
