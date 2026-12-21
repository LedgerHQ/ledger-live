import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { addPostOnboardingAction } from "@ledgerhq/live-common/postOnboarding/actions";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import { SeedPath } from "@features/platform-device-onboarding";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import { useDispatch, useSelector } from "~/context/hooks";
import { setHasBeenUpsoldProtect } from "~/actions/settings";
import { NavigatorName, ScreenName } from "~/const";
import { hasCompletedOnboardingSelector } from "~/reducers/settings";
import type { DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import { completeSeededOnboarding } from "LLM/features/DeviceOnboarding/hooks/useCompleteSeededOnboarding";
import { resetToPortfolio } from "LLM/features/DeviceOnboarding/utils/exitActions";
import { useRestoreRecoverHandoff } from "./useRestoreRecoverHandoff";

/** Dedicated so Braze can tell a deferred Recover from a plain skip. The tracking-plan name is still open. */
const recoverDeferredEvent = "recover_deferred_from_new_seed";
const defaultProtectId = "protect-prod";

type Input = Readonly<{
  navigation: NavigationProp<ParamListBase>;
  onboarding: DeviceOnboardingSession;
  focused: boolean;
  recoverInOnboarding: boolean;
  unseeded: boolean;
  seedPath: SeedPath | null;
  offerSync: boolean;
  unseededFunnel: UnseededFunnel | null;
  wasReadOnlyAtEntry: boolean;
  trackUnseededDone: () => void;
  allowLeave: MutableRefObject<boolean>;
  restoreShown: () => boolean;
}>;

/** The Recover pitch after a new seed, the restore handoff, and the exit of an unseeded setup. */
export function useFunnelRecover({
  navigation,
  onboarding,
  focused,
  recoverInOnboarding,
  unseeded,
  seedPath,
  offerSync,
  unseededFunnel,
  wasReadOnlyAtEntry,
  trackUnseededDone,
  allowLeave,
  restoreShown,
}: Input) {
  const dispatch = useDispatch();
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);
  const showsRecoverDetail = useFeature("recoverDetailedDrawerOnboarding")?.enabled === true;
  const recoverFeature = useFeature("protectServicesMobile");
  const recoverAvailable = recoverInOnboarding && recoverFeature?.enabled === true;
  const protectId = recoverFeature?.params?.protectId ?? defaultProtectId;
  const [pastRecover, setPastRecover] = useState(false);
  const awaitingRecoverReturn = useRef(false);
  const liveDevice = onboarding.liveDevice;
  const hasActiveSession = onboarding.device !== null;

  useEffect(() => {
    if (!focused || !awaitingRecoverReturn.current) return;
    awaitingRecoverReturn.current = false;
    setPastRecover(true);
  }, [focused]);

  const finishUnseeded = useCallback(
    (sawRecoverPitch: boolean) => {
      trackUnseededDone();
      completeSeededOnboarding(dispatch, wasReadOnlyAtEntry, hasCompletedOnboarding);
      if (sawRecoverPitch) dispatch(setHasBeenUpsoldProtect(true));
      allowLeave.current = true;
      resetToPortfolio(navigation);
    },
    [
      allowLeave,
      dispatch,
      hasCompletedOnboarding,
      navigation,
      trackUnseededDone,
      wasReadOnlyAtEntry,
    ],
  );

  const syncOfferDecided = useRef(false);
  const recoverPitchBlocksKaraoke =
    recoverAvailable && seedPath === SeedPath.NewSeed && !pastRecover;
  const readyForKaraoke = unseeded && onboarding.state === "done" && !recoverPitchBlocksKaraoke;
  useEffect(() => {
    if (!focused || !readyForKaraoke || syncOfferDecided.current) return;
    syncOfferDecided.current = true;
    if (!offerSync || !hasActiveSession || !liveDevice) return;
    navigation.navigate(ScreenName.DeviceOnboardingSyncOffer, {
      device: liveDevice,
      wasReadOnlyAtEntry,
      unseeded: true,
      seededResult: null,
      ...(unseededFunnel ? { unseededProps: unseededFunnel.props } : {}),
    });
  }, [
    focused,
    hasActiveSession,
    liveDevice,
    navigation,
    offerSync,
    readyForKaraoke,
    unseededFunnel,
    wasReadOnlyAtEntry,
  ]);

  const continueRestore = useRestoreRecoverHandoff({
    focused,
    liveDevice,
    navigation,
    pollingPaused: onboarding.context?.pollingPaused === true,
    protectId,
    restoreShown,
    send: onboarding.send,
    state: onboarding.state,
  });

  const openRecover = useCallback(() => {
    if (!recoverAvailable) return;
    trackUnseededDone();
    awaitingRecoverReturn.current = true;
    navigation.navigate(NavigatorName.Base, {
      screen: ScreenName.DeviceOnboardingRecover,
      params: {
        platform: protectId,
        device: liveDevice ?? undefined,
      },
    });
  }, [liveDevice, navigation, protectId, recoverAvailable, trackUnseededDone]);

  const remindRecoverLater = useCallback(() => {
    dispatch(addPostOnboardingAction({ actionId: PostOnboardingActionId.recover }));
    track(recoverDeferredEvent, { ...unseededFunnel?.props, page: "Recover new seed" });
    setPastRecover(true);
  }, [dispatch, unseededFunnel]);

  return {
    showsRecoverDetail,
    recoverAvailable,
    pastRecover,
    skipRecover: useCallback(() => setPastRecover(true), []),
    continueRestore,
    openRecover,
    remindRecoverLater,
    finishUnseeded,
  };
}
