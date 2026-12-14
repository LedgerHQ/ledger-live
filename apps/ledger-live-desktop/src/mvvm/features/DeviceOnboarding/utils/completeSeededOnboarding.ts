import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { useDispatch } from "LLD/hooks/redux";
import {
  saveSettings,
  setHasBeenUpsoldRecover,
  setHasRedirectedToPostOnboarding,
  setLastOnboardedDevice,
  setOnboardingUseCase,
} from "~/renderer/actions/settings";
import { OnboardingUseCase } from "~/renderer/components/Onboarding/OnboardingUseCase";

type CompleteSeededOnboardingInput = {
  dispatch: ReturnType<typeof useDispatch>;
  device: Device | null;
  wasReadOnlyAtEntry: boolean;
};

export function completeSeededOnboarding({
  dispatch,
  device,
  wasReadOnlyAtEntry,
}: CompleteSeededOnboardingInput) {
  dispatch(saveSettings({ hasCompletedOnboarding: true }));
  dispatch(setLastOnboardedDevice(device));
  if (!wasReadOnlyAtEntry) return;
  dispatch(setHasRedirectedToPostOnboarding(false));
  dispatch(setHasBeenUpsoldRecover(false));
  dispatch(setOnboardingUseCase(OnboardingUseCase.connectDevice));
}
