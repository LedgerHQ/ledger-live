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
  /** Off for an unseeded device: the use case that the entry chose stays. */
  setsOnboardingUseCase?: boolean;
};

export function completeSeededOnboarding({
  dispatch,
  device,
  wasReadOnlyAtEntry,
  setsOnboardingUseCase = true,
}: CompleteSeededOnboardingInput) {
  dispatch(saveSettings({ hasCompletedOnboarding: true }));
  dispatch(setLastOnboardedDevice(device, "seeded_onboarding"));
  if (!wasReadOnlyAtEntry) return;
  dispatch(setHasRedirectedToPostOnboarding(false));
  dispatch(setHasBeenUpsoldRecover(false));
  if (setsOnboardingUseCase) dispatch(setOnboardingUseCase(OnboardingUseCase.connectDevice));
}
