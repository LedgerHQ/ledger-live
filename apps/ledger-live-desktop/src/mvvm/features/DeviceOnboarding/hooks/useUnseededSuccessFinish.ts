import { useCallback, useRef, useState } from "react";
import { SeedPath } from "@features/platform-device-onboarding";
import { useDispatch } from "LLD/hooks/redux";
import { setHasBeenUpsoldRecover, setOnboardingUseCase } from "~/renderer/actions/settings";
import { OnboardingUseCase } from "~/renderer/components/Onboarding/OnboardingUseCase";
import type { UnseededSuccessProps } from "../components/Success/types";
import { completeSeededOnboarding } from "../utils/completeSeededOnboarding";
import { useCompletionLanding } from "./useCompletionLanding";
import { useRecoverInOnboarding } from "./useRecoverInOnboarding";

function recoverUpsellUseCase(seedPath: SeedPath | null): OnboardingUseCase {
  return seedPath === SeedPath.RestorePhrase || seedPath === SeedPath.RecoveryKey
    ? OnboardingUseCase.recoveryPhrase
    : OnboardingUseCase.setupDevice;
}

/** The one way out of an unseeded funnel: the event, the completion, then the landing. */
export function useUnseededSuccessFinish({
  device,
  seedPath,
  deviceSaved = false,
  wasReadOnlyAtEntry,
  sawRecoverPitch,
  trackUnseededDone,
}: UnseededSuccessProps & { deviceSaved?: boolean }): () => void {
  const dispatch = useDispatch();
  const recoverInOnboarding = useRecoverInOnboarding();
  const skipRecoverUpsell =
    sawRecoverPitch ||
    (wasReadOnlyAtEntry && (recoverInOnboarding || seedPath === SeedPath.Recover));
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
      if (skipRecoverUpsell) {
        dispatch(setHasBeenUpsoldRecover(true));
      } else if (wasReadOnlyAtEntry) {
        dispatch(setOnboardingUseCase(recoverUpsellUseCase(seedPath)));
      }
    }
    setHasCompleted(true);
  }, [
    device,
    deviceSaved,
    dispatch,
    seedPath,
    skipRecoverUpsell,
    trackUnseededDone,
    wasReadOnlyAtEntry,
  ]);
}
