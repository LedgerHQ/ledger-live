import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addPostOnboardingAction } from "@ledgerhq/live-common/postOnboarding/actions";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import {
  useIsFocused,
  useNavigation,
  useRoute,
  type NavigationProp,
  type ParamListBase,
  type RouteProp,
} from "@react-navigation/native";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-mobile";
import {
  type ChecksTracking,
  checksScreenForPhase,
  deviceLockedState,
  isDeviceOffDuringChecks,
  lastSavedStepName,
  phaseOf,
  unseededChecksTracking,
  useAfterDelay,
  useSeededFunnelTracking,
  useUnseededFunnelTracking,
} from "@features/flow-device-onboarding";
import {
  deviceReportsRecoveryKey,
  isFirmwareUpdateDelegated,
  SeedPath,
  updateWaitsForSeed,
  type DeviceOnboardingContext,
  type DeviceOnboardingExitReason,
} from "@features/platform-device-onboarding";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import { useTranslation } from "~/context/Locale";
import { useDispatch, useSelector } from "~/context/hooks";
import { setHasBeenUpsoldProtect } from "~/actions/settings";
import { NavigatorName, ScreenName } from "~/const";
import { hasCompletedOnboardingSelector } from "~/reducers/settings";
import { knownDevicesSelector } from "~/reducers/knownDevices";
import { type DeviceOnboardingNavigatorParamList } from "LLM/features/DeviceOnboarding/navigation/types";
import {
  useDeviceOnboardingHost,
  useDeviceOnboardingSession,
} from "LLM/features/DeviceOnboarding/hooks/DeviceOnboardingProvider";
import { type DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import { useFirmwareUpdateHandoverAdapter } from "LLM/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter";
import { useOfferSync } from "LLM/features/DeviceOnboarding/hooks/useOfferSync";
import { useReconnectWhileDeviceOff } from "LLM/features/DeviceOnboarding/hooks/useReconnectWhileDeviceOff";
import { onboardingButtons } from "@features/platform-device-onboarding-analytics";
import { useUnseededDoneTracking } from "LLM/features/DeviceOnboarding/analytics/useUnseededDoneTracking";
import { completeSeededOnboarding } from "LLM/features/DeviceOnboarding/hooks/useCompleteSeededOnboarding";
import { resetToPortfolio } from "LLM/features/DeviceOnboarding/utils/exitActions";
import {
  canRetryWithoutUser,
  giveUpAfterPowerOnMs,
  powerOnAfterUpdateDelayMs,
} from "LLM/features/DeviceOnboarding/utils/deviceOff";
import { selectPairedKnownDevices } from "LLM/features/DeviceOnboarding/utils/pairedDevice";
import { useRestoreDismissal, useUnseededFunnelViewModel } from "./useUnseededFunnelViewModel";
import {
  awaitingSessionAfterFirmwareUpdateState,
  type DeviceOnboardingFunnelModel,
} from "./funnelModel";
import {
  blockBack,
  quitOrLeaveSession,
  setupQuit,
  genuineCheckCompleted,
  leaveRules,
  quitConfirmationWhileUnlocked,
} from "./funnelLeave";
import { type HeldState, isHoldingLockedScreen, nextHeldState } from "./heldScreen";
import {
  successScreen,
  earlyScreen,
  withUnlockSheet,
  checksWhileDeviceOff,
  checksScreen,
  restoreDismiss,
  screenForUnseeded,
} from "./funnelScreens";
import { useRestoreRecoverHandoff } from "./useRestoreRecoverHandoff";

export type { DeviceOnboardingFunnelModel, QuitConfirmationModel } from "./funnelModel";

/** Dedicated so Braze can tell a deferred Recover from a plain skip. The tracking-plan name is still open. */
const recoverDeferredEvent = "recover_deferred_from_new_seed";
const defaultProtectId = "protect-prod";

type FunnelRoute = RouteProp<DeviceOnboardingNavigatorParamList, ScreenName.DeviceOnboardingFunnel>;

function connectWhenIdle(
  started: { current: boolean },
  onboarding: {
    status: string;
    state: string | null;
    error: string | null;
    connect: () => void;
  },
) {
  if (started.current) return;
  started.current = true;
  if (onboarding.status !== "idle" || onboarding.state !== null || onboarding.error) return;
  onboarding.connect();
}

export function useDeviceOnboardingFunnelViewModel(): DeviceOnboardingFunnelModel {
  const dmk = useDeviceManagementKit();
  const allKnownDevices = useSelector(knownDevicesSelector);
  const { pairedDeviceId, wasReadOnlyAtEntry } = useRoute<FunnelRoute>().params;
  const knownDevices = useMemo(
    () => selectPairedKnownDevices(allKnownDevices, pairedDeviceId),
    [allKnownDevices, pairedDeviceId],
  );
  const offerSync = useOfferSync();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { t } = useTranslation();
  const allowLeave = useRef(false);
  const quitSent = useRef(false);
  const [quitConfirmationOpen, setQuitConfirmationOpen] = useState(false);
  const [firmwareUpdateStarted, setFirmwareUpdateStarted] = useState(false);
  const onboarding = useDeviceOnboardingSession();
  const started = useRef(false);
  const dismissRestoreRef = useRef<(() => void) | null>(null);
  const [heldState, setHeldState] = useState<HeldState | null>(null);
  const dismissRestore = useCallback(() => {
    const dismiss = dismissRestoreRef.current;
    if (!dismiss) return false;
    dismiss();
    return true;
  }, []);
  const restoreShown = useCallback(() => dismissRestoreRef.current !== null, []);
  const onboardedOnEntry = onboarding.context?.onboardedOnEntry ?? null;
  const { confirmsQuit, heldBackUpdatePending } = leaveRules(
    onboarding.context,
    onboarding.snapshot?.context,
  );
  const machineState = onboarding.state;
  const locked = machineState === deviceLockedState;
  const holdingLockedScreen = isHoldingLockedScreen(machineState, heldState);
  const returningFromFirmwareUpdate = onboarding.context?.returningFromFirmwareUpdate === true;
  const deviceOffDuringChecks = isDeviceOffDuringChecks({
    machineState,
    heldMachineState: heldState?.state ?? null,
    onboardedOnEntry,
    hasLiveDevice: onboarding.liveDevice !== null,
    returningFromFirmwareUpdate,
    heldBackUpdatePending,
  });
  const holdingPreviousScreen = holdingLockedScreen || deviceOffDuringChecks;
  const shownState = holdingPreviousScreen ? (heldState?.state ?? machineState) : machineState;
  const seededTracking = useSeededFunnelTracking({
    machineState: shownState,
    machineContext: onboarding.snapshot?.context ?? null,
    firmwareUpdateStarted,
  });
  const { trackClick, trackAbort, trackExit } = seededTracking;
  const focused = useIsFocused();
  const recoverInOnboarding = useFeature("deviceOnboarding")?.params?.recover ?? true;
  const restoreDismissal = useRestoreDismissal(shownState, recoverInOnboarding);
  const unseededFunnel = useUnseededFunnelTracking({
    focused,
    machineState: restoreDismissal.visibleState,
    machineContext: onboarding.snapshot?.context ?? null,
  });
  const trackUnseededDone = useUnseededDoneTracking({
    funnel: unseededFunnel,
    firmwareKind: onboarding.snapshot?.context.firmware?.kind ?? null,
  });
  const checksTracking = useMemo<ChecksTracking>(
    () =>
      unseededFunnel
        ? unseededChecksTracking(unseededFunnel.props)
        : {
            funnelProps: seededTracking.funnelProps,
            trackClick,
            screensFor: seededTracking.screensFor,
          },
    [unseededFunnel, seededTracking.funnelProps, seededTracking.screensFor, trackClick],
  );
  const onLeave = useCallback(
    (reason: DeviceOnboardingExitReason, context: DeviceOnboardingContext) => {
      allowLeave.current = true;
      return trackExit(reason, context);
    },
    [trackExit],
  );
  const host = useMemo(
    () => ({ navigation, onLeave, dmk, knownDevices, offerSync, wasReadOnlyAtEntry }),
    [dmk, knownDevices, navigation, offerSync, onLeave, wasReadOnlyAtEntry],
  );
  useDeviceOnboardingHost(host);

  useEffect(() => {
    connectWhenIdle(started, onboarding);
  }, [onboarding]);

  const sessionReady = onboarding.sendableEvents.some(
    ({ event }) => event.type === "SESSION_READY",
  );
  const send = onboarding.send;

  useEffect(() => {
    if (!sessionReady) return;
    send({ type: "SESSION_READY" });
  }, [send, sessionReady]);

  const leave = useCallback(() => {
    allowLeave.current = true;
    trackAbort();
    onboarding.reset();
    navigation.goBack();
  }, [navigation, onboarding, trackAbort]);

  const leaveFinishedSetup = useCallback(() => {
    allowLeave.current = true;
    resetToPortfolio(navigation);
  }, [navigation]);

  const leaveFirmwareReconnect = useCallback(() => {
    allowLeave.current = true;
    onboarding.abortFirmwareReconnect();
  }, [onboarding]);

  const quitMachine = useCallback(() => {
    send({ type: "QUIT" });
  }, [send]);

  const { close: closeFirmwareHandover } = useFirmwareUpdateHandoverAdapter({
    device: onboarding.liveDevice,
    isDeviceOnboarded: onboarding.context?.isOnboarded ?? false,
    machineState: onboarding.state,
    currentSessionId: onboarding.device?.sessionId ?? null,
    send: onboarding.send,
    onReconnectRequired: onboarding.reconnectAfterUpdate,
  });

  const requestQuit = useCallback(() => {
    setQuitConfirmationOpen(true);
  }, []);

  const continueSetup = useCallback(() => {
    setQuitConfirmationOpen(false);
  }, []);

  const leaveWithoutSaving = useCallback(() => {
    if (quitSent.current) return;
    quitSent.current = true;
    setQuitConfirmationOpen(false);
    // The machine is already final here: QUIT has nowhere to go, and completed did not navigate.
    if (onboarding.state === "done") {
      allowLeave.current = true;
      resetToPortfolio(navigation);
      return;
    }
    if (isFirmwareUpdateDelegated(onboarding.state)) closeFirmwareHandover();
    send({ type: "QUIT" });
  }, [closeFirmwareHandover, navigation, onboarding.state, send]);

  const unseeded = onboardedOnEntry === false;
  const seedPath = onboarding.snapshot?.context.seedPath ?? null;
  const updateAfterSetup = onboarding.snapshot?.context.updateAfterSetup === true;
  if (!confirmsQuit && quitConfirmationOpen) setQuitConfirmationOpen(false);

  const quitOrLeave = useCallback(() => {
    quitOrLeaveSession({
      allowLeave: allowLeave.current,
      state: onboarding.state,
      status: onboarding.status,
      unseeded,
      seedPath,
      confirmsQuit,
      quitConfirmationOpen,
      leaveFirmwareReconnect,
      closeFirmwareHandover,
      requestQuit,
      continueSetup,
      quitMachine,
      leave,
      leaveFinishedSetup,
      dismissRestore,
    });
  }, [
    closeFirmwareHandover,
    continueSetup,
    dismissRestore,
    leave,
    leaveFinishedSetup,
    leaveFirmwareReconnect,
    onboarding.state,
    onboarding.status,
    quitConfirmationOpen,
    quitMachine,
    requestQuit,
    confirmsQuit,
    seedPath,
    unseeded,
  ]);

  const retry = useCallback(() => {
    onboarding.reset();
    onboarding.connect();
  }, [onboarding]);

  const reconnect = useCallback(() => {
    onboarding.connect();
  }, [onboarding]);

  useEffect(
    () =>
      navigation.addListener("beforeRemove", event => {
        blockBack(event, {
          allowLeave: allowLeave.current,
          state: onboarding.state,
          status: onboarding.status,
          unseeded,
          seedPath,
          confirmsQuit,
          quitConfirmationOpen,
          leaveFirmwareReconnect,
          closeFirmwareHandover,
          requestQuit,
          continueSetup,
          quitMachine,
          leave,
          leaveFinishedSetup,
          dismissRestore,
        });
      }),
    [
      closeFirmwareHandover,
      continueSetup,
      dismissRestore,
      leave,
      leaveFinishedSetup,
      leaveFirmwareReconnect,
      navigation,
      onboarding.state,
      onboarding.status,
      quitConfirmationOpen,
      quitMachine,
      requestQuit,
      confirmsQuit,
      seedPath,
      unseeded,
    ],
  );

  const { connect } = onboarding;
  const liveDeviceId = onboarding.liveDevice?.deviceId;
  const reconnectToLiveDevice = useCallback(() => connect(liveDeviceId), [connect, liveDeviceId]);
  useReconnectWhileDeviceOff({
    deviceOff: deviceOffDuringChecks,
    error: onboarding.error,
    connect: reconnectToLiveDevice,
  });
  const phase = phaseOf(
    shownState,
    onboardedOnEntry,
    returningFromFirmwareUpdate,
    heldBackUpdatePending,
  );
  const waitingForUpdatedDevice =
    phase === "resumingChecks" && machineState === awaitingSessionAfterFirmwareUpdateState;
  const waitedLongForDeviceAfterUpdate = useAfterDelay(
    waitingForUpdatedDevice,
    powerOnAfterUpdateDelayMs,
  );
  const [waitAttempt, setWaitAttempt] = useState(0);
  const askingToPowerOn = waitedLongForDeviceAfterUpdate || deviceOffDuringChecks;
  const gaveUpWaiting = useAfterDelay(askingToPowerOn, giveUpAfterPowerOnMs, waitAttempt);
  const reconnectFailed =
    gaveUpWaiting ||
    (onboarding.error !== null &&
      (waitingForUpdatedDevice ||
        (deviceOffDuringChecks && !canRetryWithoutUser(onboarding.error))));
  const retryAfterFailure = useCallback(() => {
    setWaitAttempt(previous => previous + 1);
    if (waitingForUpdatedDevice) reconnect();
    else reconnectToLiveDevice();
  }, [reconnect, reconnectToLiveDevice, waitingForUpdatedDevice]);
  const screenState = checksScreenForPhase(
    phase,
    shownState,
    onboarding.context?.checksPaused === true,
    onboardedOnEntry === true,
  );
  const device = onboarding.liveDevice;
  const closeLabel = t("deviceOnboarding.checks.close");
  const quitConfirmation = quitConfirmationWhileUnlocked(
    confirmsQuit,
    quitConfirmationOpen,
    holdingLockedScreen,
    onboardedOnEntry === true
      ? t("deviceOnboarding.quitConfirmation.steps.checks")
      : lastSavedStepName(onboarding.state, onboarding.context?.currentSetupStep, t),
    continueSetup,
    leaveWithoutSaving,
  );
  const leaveFromHeader = confirmsQuit ? requestQuit : quitMachine;
  const suspendSheets =
    holdingLockedScreen ||
    deviceOffDuringChecks ||
    waitedLongForDeviceAfterUpdate ||
    reconnectFailed ||
    quitConfirmation?.isOpen === true;
  const dispatch = useDispatch();
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);
  const recoverFeature = useFeature("protectServicesMobile");
  const recoverAvailable = recoverInOnboarding && recoverFeature?.enabled === true;
  const protectId = recoverFeature?.params?.protectId ?? defaultProtectId;
  const [pastRecover, setPastRecover] = useState(false);
  const awaitingRecoverReturn = useRef(false);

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
    [dispatch, hasCompletedOnboarding, navigation, trackUnseededDone, wasReadOnlyAtEntry],
  );

  const syncOfferDecided = useRef(false);
  const liveDevice = onboarding.liveDevice;
  const recoverPitchBlocksKaraoke =
    recoverAvailable && seedPath === SeedPath.NewSeed && !pastRecover;
  const readyForKaraoke = unseeded && machineState === "done" && !recoverPitchBlocksKaraoke;
  useEffect(() => {
    if (!focused || !readyForKaraoke || syncOfferDecided.current) return;
    syncOfferDecided.current = true;
    if (!offerSync || !liveDevice) return;
    navigation.navigate(ScreenName.DeviceOnboardingSyncOffer, {
      device: liveDevice,
      wasReadOnlyAtEntry,
      unseeded: true,
      seededResult: null,
      ...(unseededFunnel ? { unseededProps: unseededFunnel.props } : {}),
    });
  }, [
    focused,
    liveDevice,
    navigation,
    offerSync,
    readyForKaraoke,
    unseededFunnel,
    wasReadOnlyAtEntry,
  ]);

  const continueRestore = useRestoreRecoverHandoff({
    focused,
    liveDevice: onboarding.liveDevice,
    navigation,
    pollingPaused: onboarding.context?.pollingPaused === true,
    protectId,
    restoreShown,
    send,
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
        device: onboarding.liveDevice ?? undefined,
      },
    });
  }, [navigation, onboarding.liveDevice, protectId, recoverAvailable, trackUnseededDone]);

  const remindRecoverLater = useCallback(() => {
    dispatch(addPostOnboardingAction({ actionId: PostOnboardingActionId.recover }));
    track(recoverDeferredEvent, { page: "Recover new seed" });
    setPastRecover(true);
  }, [dispatch]);

  const unseededSetup = useUnseededFunnelViewModel({
    machineState: shownState,
    liveMachineState: machineState,
    restoreDismissal,
    onboardedOnEntry,
    updateAfterSetup: holdsUpdateUntilSetup(onboarding.snapshot?.context),
    seeded: onboarding.snapshot?.context.isOnboarded === true,
    funnelRecoversDrop: deviceOffDuringChecks,
    currentStep: onboarding.context?.currentOnboardingStep ?? null,
    seedPath,
    pastRecover,
    recoverAvailable,
    checksPaused: onboarding.context?.checksPaused === true,
    genuineFailureKind: readString(onboarding.context?.genuineFailureKind),
    deviceNotGenuine:
      genuineCheckCompleted(onboarding.context) &&
      onboarding.context?.genuineFailureKind === "DEVICE_NOT_GENUINE",
    firmwareVersion: readString(onboarding.context?.firmwareVersion),
    availableFirmwareVersion: readString(onboarding.context?.availableFirmwareVersion),
    firmwareDeclined: onboarding.snapshot?.context.firmware?.kind === "declined",
    skipNeedsConfirmation: onboarding.snapshot?.context.skipNeedsConfirmation === true,
    reportsRecoveryKey: deviceReportsRecoveryKey(
      onboarding.context?.deviceModelId,
      readString(onboarding.context?.firmwareVersion) ?? "",
    ),
    device: onboarding.liveDevice,
    funnelProps: unseededFunnel?.props ?? null,
    connectionError: onboarding.error,
    suspendSheets,
    reconnect: reconnectToLiveDevice,
    send,
    onQuit: setupQuit({
      confirmsQuit,
      liveState: machineState,
      state: onboarding.state,
      requestQuit,
      leaveFirmwareReconnect,
      closeFirmwareHandover,
      quitMachine,
    }),
  });
  dismissRestoreRef.current = restoreDismiss(unseededSetup);

  const screen = {
    state: shownState,
    liveState: machineState,
    error: onboarding.error,
    device,
    screenState,
    phase,
    unseeded,
    seedPath,
    wasReadOnlyAtEntry,
    confirmsQuit,
    suspendSheets,
    quitConfirmation,
    copy: {
      failedTitle: t("deviceOnboarding.connection.failed"),
      connectingTitle: t("deviceOnboarding.connection.connecting"),
      retryLabel: t("common.retry"),
      closeLabel,
    },
    retry,
    reconnect,
    leaveFirmwareReconnect,
    quitOrLeave,
    leaveFromHeader,
    requestQuit,
    closeFirmwareHandover,
    send,
    firmwareVersion: readString(onboarding.context?.firmwareVersion),
    availableFirmwareVersion: readString(onboarding.context?.availableFirmwareVersion),
    firmwareUpToDate: onboarding.context?.firmwareUpToDate === true,
    genuineFailureKind: readString(onboarding.context?.genuineFailureKind),
    tracking: checksTracking,
    unseededFunnel,
    trackUnseededDone,
    markUpdateAccepted: () => setFirmwareUpdateStarted(true),
    withCloseClick: (quit: () => void) => () => {
      checksTracking.trackClick(onboardingButtons.close);
      quit();
    },
    updateAfterSetup,
  };
  const built =
    successScreen(screen) ??
    screenForUnseeded(unseededSetup, {
      quitConfirmation,
      suspendSheets,
      unseededFunnel,
      deviceType: device?.modelId ?? null,
      deviceVersion: readString(onboarding.context?.firmwareVersion),
      onSkip: () => setPastRecover(true),
      onRemindLater: remindRecoverLater,
      onOpenLiveApp: openRecover,
      onContinueRestore: continueRestore,
      onClose: requestQuit,
      onFinish: finishUnseeded,
    }) ??
    earlyScreen(screen) ??
    checksScreen(screen);
  const nextHeld = nextHeldState(
    heldState,
    machineState,
    holdingPreviousScreen,
    built.status === "checks" ||
      built.status === "setup" ||
      built.status === "unseededIntroKaraoke" ||
      built.status === "recoverRestore" ||
      built.status === "recoverNewSeed" ||
      built.status === "success",
  );
  if (nextHeld !== heldState) setHeldState(nextHeld);

  return checksWhileDeviceOff(withUnlockSheet(built, holdingLockedScreen, locked, device), {
    active: deviceOffDuringChecks || waitedLongForDeviceAfterUpdate || reconnectFailed,
    device,
    quitConfirmationOpen: quitConfirmation?.isOpen === true,
    onQuit: screen.withCloseClick(
      waitingForUpdatedDevice ? leaveFirmwareReconnect : leaveFromHeader,
    ),
    onRetry: reconnectFailed ? retryAfterFailure : null,
  });
}

/** An unseeded Nano whose OS can only update once it is seeded. */
function holdsUpdateUntilSetup(
  context: NonNullable<DeviceOnboardingSession["snapshot"]>["context"] | undefined,
): boolean {
  if (!context) return false;
  if (context.updateAfterSetup) return true;
  if (context.firmwareVersion === null || context.onboardedOnEntry !== false) return false;
  return updateWaitsForSeed({
    currentVersion: context.firmwareVersion,
    deviceModelId: context.deviceModelId,
    isOnboarded: false,
  });
}

function readString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}
