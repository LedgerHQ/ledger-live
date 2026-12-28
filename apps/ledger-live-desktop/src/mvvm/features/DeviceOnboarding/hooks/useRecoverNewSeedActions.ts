import { useCallback } from "react";
import { useNavigate } from "react-router";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  Source,
  useTouchScreenOnboardingUpsellPath,
  useUpsellPath,
} from "@ledgerhq/live-common/hooks/recoverFeatureFlag";
import { addPostOnboardingAction } from "@ledgerhq/live-common/postOnboarding/actions";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import { useDispatch } from "LLD/hooks/redux";
import { setHasBeenUpsoldRecover } from "~/renderer/actions/settings";
import { touchScreenDeviceModelIds } from "~/renderer/hooks/useAutoRedirectToPostOnboarding/useOpenRecoverCallback";
import { completeSeededOnboarding } from "../utils/completeSeededOnboarding";

const recoverDeferredEvent = "recover_deferred_from_new_seed";
const recoverDeferredPage = "Recover new seed";

type Input = Readonly<{
  funnel: UnseededFunnel | null;
  device: Device | null;
  wasReadOnlyAtEntry: boolean;
  trackUnseededDone: () => void;
  onContinue: () => void;
}>;

export function useRecoverNewSeedActions({
  funnel,
  device,
  wasReadOnlyAtEntry,
  trackUnseededDone,
  onContinue,
}: Input) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const recoverFeature = useFeature("protectServicesDesktop");
  const showsDetail = useFeature("recoverDetailedDrawerOnboarding")?.enabled === true;
  const touchScreenPath = useTouchScreenOnboardingUpsellPath(
    recoverFeature,
    Source.LLD_ONBOARDING_24,
  );
  const upsellPath = useUpsellPath(recoverFeature);
  const isTouchScreen = device !== null && touchScreenDeviceModelIds.includes(device.modelId);
  const recoverPath = isTouchScreen ? touchScreenPath : upsellPath;

  const openRecover = useCallback(() => {
    trackUnseededDone();
    completeSeededOnboarding({
      dispatch,
      device,
      wasReadOnlyAtEntry,
      setsOnboardingUseCase: false,
    });
    dispatch(setHasBeenUpsoldRecover(true));
    navigate(recoverPath ?? "/");
  }, [device, dispatch, navigate, recoverPath, trackUnseededDone, wasReadOnlyAtEntry]);

  const remindLater = useCallback(() => {
    dispatch(addPostOnboardingAction({ actionId: PostOnboardingActionId.recover }));
    track(recoverDeferredEvent, { ...funnel?.props, page: recoverDeferredPage });
    onContinue();
  }, [dispatch, funnel, onContinue]);

  return { showsDetail, openRecover, remindLater };
}
