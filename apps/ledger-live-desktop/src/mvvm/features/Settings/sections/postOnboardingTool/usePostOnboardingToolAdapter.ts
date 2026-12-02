import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router";
import { DeviceModelId } from "@ledgerhq/devices";
import { setPostOnboardingDate } from "@ledgerhq/live-common/postOnboarding/actions";
import { useStartPostOnboardingCallback } from "@ledgerhq/live-common/postOnboarding/hooks/index";
import { onboardingDateSelector } from "@ledgerhq/live-common/postOnboarding/reducer";
import type {
  PostOnboardingToolDevice,
  PostOnboardingToolPort,
} from "@features/flow-settings-debug";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useNavigateToPostOnboardingHubCallback } from "~/renderer/components/PostOnboardingHub/logic/useNavigateToPostOnboardingHubCallback";

const DEVICE_MODEL_IDS: Record<PostOnboardingToolDevice, DeviceModelId> = {
  stax: DeviceModelId.stax,
  europa: DeviceModelId.europa,
  apex: DeviceModelId.apex,
};

/** The post-onboarding tool's port on desktop, on the live-common post onboarding store and hub. */
export function usePostOnboardingToolAdapter(): PostOnboardingToolPort {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const onboardingDate = useSelector(onboardingDateSelector);
  const startPostOnboardingForDevice = useStartPostOnboardingCallback();
  const navigateToPostOnboardingHub = useNavigateToPostOnboardingHubCallback();

  const startPostOnboarding = useCallback<PostOnboardingToolPort["startPostOnboarding"]>(
    ({ device, mock }) =>
      startPostOnboardingForDevice({
        deviceModelId: DEVICE_MODEL_IDS[device],
        mock,
        fallbackIfNoAction: () => navigate("/"),
        canShowRecover: true,
      }),
    [startPostOnboardingForDevice, navigate],
  );

  const setOnboardingDate = useCallback(
    (date: Date | null) => dispatch(setPostOnboardingDate({ onboardingDate: date })),
    [dispatch],
  );

  const openHub = useCallback(() => navigateToPostOnboardingHub(), [navigateToPostOnboardingHub]);

  return useMemo(
    () => ({ onboardingDate, startPostOnboarding, setOnboardingDate, openHub }),
    [onboardingDate, startPostOnboarding, setOnboardingDate, openHub],
  );
}
