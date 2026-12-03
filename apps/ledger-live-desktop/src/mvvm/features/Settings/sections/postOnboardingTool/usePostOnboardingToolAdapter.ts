import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router";
import { DeviceModelId } from "@ledgerhq/devices";
import { setPostOnboardingDate } from "@ledgerhq/live-common/postOnboarding/actions";
import { useStartPostOnboardingCallback } from "@ledgerhq/live-common/postOnboarding/hooks/index";
import { onboardingDateSelector } from "@ledgerhq/live-common/postOnboarding/reducer";
import type {
  PostOnboardingToolDevice,
  PostOnboardingToolPort,
  PostOnboardingToolRecoverState,
} from "@features/flow-settings-debug";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useNavigateToPostOnboardingHubCallback } from "~/renderer/components/PostOnboardingHub/logic/useNavigateToPostOnboardingHubCallback";
import { LedgerRecoverSubscriptionStateEnum } from "~/types/recoverSubscriptionState";
import { useRecoverSubscriptionState } from "./useRecoverSubscriptionState";

const DEVICE_MODEL_IDS: Record<PostOnboardingToolDevice, DeviceModelId> = {
  stax: DeviceModelId.stax,
  europa: DeviceModelId.europa,
  apex: DeviceModelId.apex,
};

const RECOVER_SUBSCRIPTION_STATES: Record<
  PostOnboardingToolRecoverState,
  LedgerRecoverSubscriptionStateEnum
> = {
  noSubscription: LedgerRecoverSubscriptionStateEnum.NO_SUBSCRIPTION,
  inProgress: LedgerRecoverSubscriptionStateEnum.BACKUP_VERIFY_IDENTITY,
  complete: LedgerRecoverSubscriptionStateEnum.BACKUP_DONE,
};

/** The post-onboarding tool's port on desktop, on the live-common post onboarding store and hub. */
export function usePostOnboardingToolAdapter(): Required<PostOnboardingToolPort> {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const onboardingDate = useSelector(onboardingDateSelector);
  const startPostOnboardingForDevice = useStartPostOnboardingCallback();
  const navigateToPostOnboardingHub = useNavigateToPostOnboardingHubCallback();
  const { setSubscriptionState } = useRecoverSubscriptionState();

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

  const setRecoverState = useCallback(
    (state: PostOnboardingToolRecoverState) =>
      setSubscriptionState(RECOVER_SUBSCRIPTION_STATES[state]),
    [setSubscriptionState],
  );

  return useMemo(
    () => ({ onboardingDate, startPostOnboarding, setOnboardingDate, openHub, setRecoverState }),
    [onboardingDate, startPostOnboarding, setOnboardingDate, openHub, setRecoverState],
  );
}
