import { useFeature } from "@features/platform-feature-flags";
import { isRecoverDisplayed } from "@ledgerhq/live-common/recover/isRecoverDisplayed";
import {
  Source,
  useAlreadySeededDevicePath,
  useRestore24Path,
  useUpsellPath,
  useTouchScreenOnboardingUpsellPath,
} from "@ledgerhq/live-common/hooks/recoverFeatureFlag";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { getNetworkState } from "@shared/network-status";
import { useCallback } from "react";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useNavigate } from "react-router";
import {
  lastOnboardedDeviceSelector,
  onboardingUseCaseSelector,
} from "~/renderer/reducers/settings";
import { OnboardingUseCase } from "~/renderer/components/Onboarding/OnboardingUseCase";
import { setHasBeenUpsoldRecover } from "~/renderer/actions/settings";

export const touchScreenDeviceModelIds: readonly DeviceModelId[] = [
  DeviceModelId.stax,
  DeviceModelId.europa,
  DeviceModelId.apex,
];

export function useOpenRecoverCallback() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const onboardingUseCase = useSelector(onboardingUseCaseSelector);
  const recoverFF = useFeature("protectServicesDesktop");
  const upsellPath = useUpsellPath(recoverFF);
  const restore24Path = useRestore24Path(recoverFF);
  const devicePairingPath = useAlreadySeededDevicePath(recoverFF);
  const touchScreenPath = useTouchScreenOnboardingUpsellPath(recoverFF, Source.LLD_ONBOARDING_24);
  const lastOnboardedDevice = useSelector(lastOnboardedDeviceSelector);

  return useCallback(
    async ({ fallbackRedirection }: { fallbackRedirection: () => void }) => {
      function redirect(path: string) {
        navigate(path);
        dispatch(setHasBeenUpsoldRecover(true));
      }
      const { isConnected } = await getNetworkState();
      if (!isConnected) {
        fallbackRedirection();
      } else if (
        lastOnboardedDevice &&
        touchScreenDeviceModelIds.includes(lastOnboardedDevice.modelId) &&
        touchScreenPath
      ) {
        redirect(touchScreenPath);
      } else if (isRecoverDisplayed(recoverFF, lastOnboardedDevice?.modelId)) {
        if (onboardingUseCase === OnboardingUseCase.setupDevice && upsellPath) {
          redirect(upsellPath);
        } else if (onboardingUseCase === OnboardingUseCase.recoveryPhrase && restore24Path) {
          redirect(restore24Path);
        } else if (onboardingUseCase === OnboardingUseCase.connectDevice && devicePairingPath) {
          redirect(devicePairingPath);
        } else {
          fallbackRedirection();
        }
      } else {
        fallbackRedirection();
      }
    },
    [
      devicePairingPath,
      dispatch,
      navigate,
      lastOnboardedDevice,
      onboardingUseCase,
      recoverFF,
      restore24Path,
      touchScreenPath,
      upsellPath,
    ],
  );
}
