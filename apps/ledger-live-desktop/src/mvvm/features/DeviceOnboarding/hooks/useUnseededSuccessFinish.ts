import { useCallback, useRef, useState } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useDispatch } from "LLD/hooks/redux";
import { setHasBeenUpsoldRecover } from "~/renderer/actions/settings";
import { completeSeededOnboarding } from "../utils/completeSeededOnboarding";
import { useCompletionLanding } from "./useCompletionLanding";

type Input = Readonly<{
  device: Device | null;
  deviceSaved?: boolean;
  wasReadOnlyAtEntry: boolean;
  /** True once the user has seen the Recover pitch: the landing then offers no second upsell. */
  sawRecoverPitch: boolean;
  trackUnseededDone: () => void;
}>;

/** The one way out of an unseeded funnel: the event, the completion, then the landing. */
export function useUnseededSuccessFinish({
  device,
  deviceSaved = false,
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
    if (!deviceSaved) {
      completeSeededOnboarding({
        dispatch,
        device,
        wasReadOnlyAtEntry,
        setsOnboardingUseCase: false,
      });
      if (sawRecoverPitch) dispatch(setHasBeenUpsoldRecover(true));
    }
    setHasCompleted(true);
  }, [device, deviceSaved, dispatch, sawRecoverPitch, trackUnseededDone, wasReadOnlyAtEntry]);
}
