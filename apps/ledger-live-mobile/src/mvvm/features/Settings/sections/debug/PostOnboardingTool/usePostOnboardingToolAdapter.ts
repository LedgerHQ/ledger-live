import { useCallback, useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import { DeviceModelId } from "@ledgerhq/devices";
import {
  removePostOnboardingActionCompleted,
  setPostOnboardingDate,
} from "@ledgerhq/live-common/postOnboarding/actions";
import { useStartPostOnboardingCallback } from "@ledgerhq/live-common/postOnboarding/hooks/index";
import { onboardingDateSelector } from "@ledgerhq/live-common/postOnboarding/reducer";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import type {
  PostOnboardingToolDevice,
  PostOnboardingToolPort,
  PostOnboardingToolRecoverState,
} from "@features/flow-settings-debug";
import type { BaseNavigation } from "~/components/RootNavigator/types/helpers";
import { NavigatorName, ScreenName } from "~/const";
import { useDispatch, useSelector } from "~/context/hooks";
import { useNavigateToPostOnboardingHubCallback } from "~/logic/postOnboarding/useNavigateToPostOnboardingHubCallback";
import { usePostOnboardingHubCompletionContext } from "~/logic/postOnboarding/usePostOnboardingHubCompletionContext";
import { setDisplayBanner, setRecoverState } from "~/reducers/recoverState";
import { setStoreValue } from "~/store";
import { LedgerRecoverSubscriptionStateEnum } from "~/types/recoverSubscriptionState";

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

export function useStartPostOnboardingWithPortfolioFallback() {
  const navigation = useNavigation<BaseNavigation>();
  const startPostOnboardingCallback = useStartPostOnboardingCallback();

  return useCallback(
    (deviceModelId: DeviceModelId, mock: boolean) =>
      startPostOnboardingCallback({
        deviceModelId,
        mock,
        fallbackIfNoAction: () =>
          navigation.navigate(NavigatorName.Main, {
            screen: NavigatorName.Portfolio,
            params: { screen: ScreenName.Portfolio },
          }),
      }),
    [navigation, startPostOnboardingCallback],
  );
}

export function usePostOnboardingToolAdapter(): Required<PostOnboardingToolPort> {
  const dispatch = useDispatch();
  const startPostOnboardingForDevice = useStartPostOnboardingWithPortfolioFallback();
  const navigateToHub = useNavigateToPostOnboardingHubCallback();
  const { protectId } = usePostOnboardingHubCompletionContext();
  const onboardingDate = useSelector(onboardingDateSelector);

  const startPostOnboarding = useCallback<PostOnboardingToolPort["startPostOnboarding"]>(
    ({ device, mock }) => startPostOnboardingForDevice(DEVICE_MODEL_IDS[device], mock),
    [startPostOnboardingForDevice],
  );

  const setOnboardingDate = useCallback(
    (date: Date | null) => dispatch(setPostOnboardingDate({ onboardingDate: date })),
    [dispatch],
  );

  const openHub = useCallback(() => navigateToHub(), [navigateToHub]);

  const applyRecoverState = useCallback(
    async (state: PostOnboardingToolRecoverState) => {
      const subscriptionState = RECOVER_SUBSCRIPTION_STATES[state];
      await setStoreValue("SUBSCRIPTION_STATE", String(subscriptionState), protectId);
      await setStoreValue("DISPLAY_BANNER", "true", protectId);
      dispatch(setDisplayBanner({ protectId, displayBanner: true }));
      dispatch(setRecoverState({ protectId, subscriptionState }));
      dispatch(removePostOnboardingActionCompleted({ actionId: PostOnboardingActionId.recover }));
    },
    [dispatch, protectId],
  );

  return useMemo(
    () => ({
      onboardingDate,
      startPostOnboarding,
      setOnboardingDate,
      openHub,
      setRecoverState: applyRecoverState,
    }),
    [onboardingDate, startPostOnboarding, setOnboardingDate, openHub, applyRecoverState],
  );
}
