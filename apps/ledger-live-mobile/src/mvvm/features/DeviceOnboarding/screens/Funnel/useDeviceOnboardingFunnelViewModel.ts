import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  isDeviceOffWhileHeld,
  isResumingSetupChecks,
  lastSavedStepName,
  phaseOf,
  toDeviceUnlockSheetProps,
  unseededChecksTracking,
  useSeededFunnelTracking,
  useUnseededFunnelTracking,
  setupQuit,
  genuineCheckCompleted,
  leaveRules,
  quitConfirmationWhileUnlocked,
  type HeldState,
  isHoldingLockedScreen,
  nextHeldState,
  awaitingSessionAfterFirmwareUpdateState,
  useRestoreDismissal,
  holdsUpdateUntilSetup,
} from "@features/flow-device-onboarding";
import {
  deviceReportsRecoveryKey,
  type DeviceOnboardingContext,
  type DeviceOnboardingExitReason,
} from "@features/platform-device-onboarding";
import { useFeature } from "@features/platform-feature-flags";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { ScreenName } from "~/const";
import { knownDevicesSelector } from "~/reducers/knownDevices";
import type { ContinueOnDeviceSheetProps } from "LLM/features/DeviceOnboarding/components/ContinueOnDeviceSheet";
import { type DeviceOnboardingNavigatorParamList } from "LLM/features/DeviceOnboarding/navigation/types";
import {
  useDeviceOnboardingHost,
  useDeviceOnboardingSession,
} from "LLM/features/DeviceOnboarding/hooks/DeviceOnboardingProvider";
import { useFirmwareUpdateHandoverAdapter } from "LLM/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter";
import { useOfferSync } from "LLM/features/DeviceOnboarding/hooks/useOfferSync";
import { onboardingButtons } from "@features/platform-device-onboarding-analytics";
import { useUnseededDoneTracking } from "LLM/features/DeviceOnboarding/analytics/useUnseededDoneTracking";
import { selectPairedKnownDevices } from "LLM/features/DeviceOnboarding/utils/pairedDevice";
import { useUnseededFunnelViewModel } from "./useUnseededFunnelViewModel";
import { type DeviceOnboardingFunnelModel } from "./funnelModel";
import {
  successScreen,
  earlyScreen,
  withUnlockSheet,
  checksWhileDeviceOff,
  checksScreen,
  restoreDismiss,
  screenForUnseeded,
} from "./funnelScreens";
import { useDeviceOffRecovery } from "./useDeviceOffRecovery";
import { useFunnelLeave } from "./useFunnelLeave";
import { useFunnelRecover } from "./useFunnelRecover";

export type { DeviceOnboardingFunnelModel } from "./funnelModel";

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

export function useDeviceOnboardingFunnelViewModel(): DeviceOnboardingFunnelModel & {
  continueOnDevice?: ContinueOnDeviceSheetProps;
} {
  const dmk = useDeviceManagementKit();
  const allKnownDevices = useSelector(knownDevicesSelector);
  const { pairedDeviceId, wasReadOnlyAtEntry, lockedAtStartup } = useRoute<FunnelRoute>().params;
  const knownDevices = useMemo(
    () => selectPairedKnownDevices(allKnownDevices, pairedDeviceId),
    [allKnownDevices, pairedDeviceId],
  );
  const offerSync = useOfferSync();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { t } = useTranslation();
  const [firmwareUpdateStarted, setFirmwareUpdateStarted] = useState(false);
  const onboarding = useDeviceOnboardingSession();
  const started = useRef(false);
  const dismissRestoreRef = useRef<(() => void) | null>(null);
  const [heldState, setHeldState] = useState<HeldState | null>(
    lockedAtStartup ? { state: deviceLockedState, afterLock: true } : null,
  );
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
  const { close: closeFirmwareHandover, unlockRequired } = useFirmwareUpdateHandoverAdapter({
    device: onboarding.liveDevice,
    isDeviceOnboarded: onboarding.context?.isOnboarded ?? false,
    machineState,
    currentSessionId: onboarding.device?.sessionId ?? null,
    offerSessionId: onboarding.snapshot?.context.sessionId,
    osVersionFrom: onboarding.snapshot?.context.firmwareVersion ?? undefined,
    send: onboarding.send,
    onReconnectRequired: onboarding.reconnectAfterUpdate,
  });
  const locked = unlockRequired || machineState === deviceLockedState;
  const holdingLockedScreen = unlockRequired || isHoldingLockedScreen(machineState, heldState);
  const returningFromFirmwareUpdate = onboarding.context?.returningFromFirmwareUpdate === true;
  const checksResume = {
    machineState,
    onboardedOnEntry,
    returningFromFirmwareUpdate,
    heldBackUpdatePending,
  };
  const resumingSetupChecks = isResumingSetupChecks(checksResume);
  const deviceOffDuringChecks = isDeviceOffWhileHeld({
    ...checksResume,
    held: heldState,
    hasLiveDevice: onboarding.liveDevice !== null,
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
  const restoreDismissal = useRestoreDismissal(shownState);
  const unseededFunnel = useUnseededFunnelTracking({
    focused,
    machineState: restoreDismissal.visibleState,
    machineContext: onboarding.snapshot?.context ?? null,
    actorRef: onboarding.actorRef,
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
  const unseeded = onboardedOnEntry === false;
  const seedPath = onboarding.snapshot?.context.seedPath ?? null;
  const leaveState = useFunnelLeave({
    navigation,
    onboarding,
    trackAbort,
    confirmsQuit,
    unseeded,
    resumingSetupChecks,
    seedPath,
    dismissRestore,
    closeFirmwareHandover,
  });
  const {
    allowLeave,
    quitConfirmationOpen,
    leaveFirmwareReconnect,
    quitMachine,
    requestQuit,
    continueSetup,
    leaveWithoutSaving,
    quitOrLeave,
    leaveFromHeader,
  } = leaveState;
  const onLeave = useCallback(
    (reason: DeviceOnboardingExitReason, context: DeviceOnboardingContext) => {
      allowLeave.current = true;
      return trackExit(reason, context);
    },
    [allowLeave, trackExit],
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

  const updateAfterSetup = onboarding.snapshot?.context.updateAfterSetup === true;
  const retry = useCallback(() => {
    onboarding.reset();
    onboarding.connect();
  }, [onboarding]);

  const phase = phaseOf(
    shownState,
    onboardedOnEntry,
    returningFromFirmwareUpdate,
    heldBackUpdatePending,
  );
  const waitingForUpdatedDevice =
    returningFromFirmwareUpdate && machineState === awaitingSessionAfterFirmwareUpdateState;
  const {
    reconnect,
    reconnectToLiveDevice,
    waitedLongForDeviceAfterUpdate,
    reconnectFailed,
    retryAfterFailure,
  } = useDeviceOffRecovery({ onboarding, deviceOffDuringChecks, waitingForUpdatedDevice });
  const showPowerOnAfterUpdate = waitedLongForDeviceAfterUpdate && !resumingSetupChecks;
  const screenState = checksScreenForPhase(
    phase,
    shownState,
    onboarding.context?.checksPaused === true,
    onboardedOnEntry === true,
  );
  const device = onboarding.liveDevice;
  const closeLabel = t("deviceOnboarding.checks.close");
  const showingQuitConfirmation = confirmsQuit && quitConfirmationOpen;
  const continueOnDevice =
    machineState === "deviceBusy" && device && !onboarding.error && !showingQuitConfirmation
      ? { ...toDeviceUnlockSheetProps(device), onQuit: leaveFromHeader }
      : undefined;
  const suspendSheets =
    !!continueOnDevice ||
    holdingLockedScreen ||
    deviceOffDuringChecks ||
    showPowerOnAfterUpdate ||
    reconnectFailed ||
    showingQuitConfirmation;
  const {
    showsRecoverDetail,
    recoverAvailable,
    pastRecover,
    skipRecover,
    continueRestore,
    openRecover,
    remindRecoverLater,
    finishUnseeded,
  } = useFunnelRecover({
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
    allowLeave: leaveState.allowLeave,
    restoreShown,
  });

  const onSetupQuit = setupQuit({
    confirmsQuit,
    resumingSetupChecks,
    liveState: machineState,
    state: onboarding.state,
    requestQuit,
    leaveFirmwareReconnect,
    closeFirmwareHandover,
    quitMachine,
  });
  const unseededSetup = useUnseededFunnelViewModel({
    machineState: shownState,
    liveMachineState: machineState,
    restoreDismissal,
    onboardedOnEntry,
    resumingSetupChecks,
    updateAfterSetup: holdsUpdateUntilSetup(onboarding.snapshot?.context),
    seeded: onboarding.snapshot?.context.isOnboarded === true,
    funnelRecoversDrop: deviceOffDuringChecks,
    currentStep: onboarding.context?.currentOnboardingStep ?? null,
    currentSetupStep: onboarding.context?.currentSetupStep ?? null,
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
    onQuit: onSetupQuit,
  });
  dismissRestoreRef.current = restoreDismiss(unseededSetup);

  const currentSetupStep = onboarding.context?.currentSetupStep;
  const holdingChecks =
    currentSetupStep == null &&
    unseededSetup?.status === "setup" &&
    unseededSetup.setup.stage.kind === "checks";
  const quitConfirmation = quitConfirmationWhileUnlocked(
    confirmsQuit,
    quitConfirmationOpen,
    holdingLockedScreen,
    onboardedOnEntry === true || resumingSetupChecks || holdingChecks
      ? t("deviceOnboarding.quitConfirmation.steps.checks")
      : lastSavedStepName(machineState, currentSetupStep, t),
    continueSetup,
    leaveWithoutSaving,
  );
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
      deviceVersions: onboarding.snapshot?.context ?? {},
      showsDetail: showsRecoverDetail,
      onSkip: skipRecover,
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

  const model = checksWhileDeviceOff(withUnlockSheet(built, holdingLockedScreen, locked, device), {
    active: deviceOffDuringChecks || showPowerOnAfterUpdate || reconnectFailed,
    device,
    quitConfirmationOpen: quitConfirmation?.isOpen === true,
    onQuit: screen.withCloseClick(waitingForUpdatedDevice ? onSetupQuit : leaveFromHeader),
    onRetry: reconnectFailed ? retryAfterFailure : null,
  });
  return continueOnDevice ? { ...model, continueOnDevice } : model;
}

function readString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}
