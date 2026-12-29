import { useCallback, useMemo, useState, type ReactNode } from "react";
import { isSyncOnboardingSupported } from "@ledgerhq/live-common/device/use-cases/isSyncOnboardingSupported";
import { useTranslation } from "react-i18next";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { deviceReportsRecoveryKey } from "@features/platform-device-onboarding";
import {
  onboardingButtons,
  onboardingPages,
  onboardingScreen,
  type FunnelProps,
} from "@features/platform-device-onboarding-analytics";
import {
  checksScreenForPhase,
  genuineCheckCompleted,
  holdsUpdateUntilSetup,
  unseededChecksTracking,
  isOsCheckAfterSetup,
  isResumingSetupChecks,
  leaveRules,
  phaseOf,
  restoreRecoverState,
  setupRecoversDrop,
  toChecksScreenProps,
  toSetupChecks,
  useContinueChecks,
  useLatched,
  useSeededFunnelTracking,
  useSessionReconnect,
  useUnseededStage,
  type ChecksTracking,
  type FlowModel,
  type OnboardingDevice,
  type QuitConfirmationModel,
  type RecoverRestoreWebScreenProps,
  type SeededFunnelTracking,
} from "@features/flow-device-onboarding";
import type { SyncOfferPhase } from "@features/flow-device-onboarding/web";
import { urls } from "~/config/urls";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { openURL } from "~/renderer/linking";
import { FUNNEL_PLATFORM } from "LLD/features/DeviceOnboarding/funnelPlatform";
import { useDeviceLanguageStep } from "LLD/features/DeviceOnboarding/hooks/useDeviceLanguageStep";
import { useLedgerSyncActivation } from "LLD/features/DeviceOnboarding/hooks/useLedgerSyncActivation";
import { useRecoverRestoreContinue } from "LLD/features/DeviceOnboarding/hooks/useRecoverRestoreContinue";
import { useSeededLedgerSyncOffer } from "LLD/features/DeviceOnboarding/hooks/useSeededLedgerSyncOffer";
import { useUnseededLedgerSyncOffer } from "LLD/features/DeviceOnboarding/hooks/useUnseededLedgerSyncOffer";
import {
  useDeviceOnboardingFunnelSheets,
  type FunnelSheets,
} from "LLD/features/DeviceOnboarding/screens/Funnel/useDeviceOnboardingFunnelSheets";
import { useFunnelQuit } from "LLD/features/DeviceOnboarding/screens/Funnel/useFunnelQuit";
import { deviceOnboardingDeviceModel } from "LLD/features/DeviceOnboarding/utils/deviceOnboardingDeviceModel";
import type {
  DeviceOnboardingFlowHostLiveDevice,
  DeviceOnboardingFlowHostProps,
  DeviceOnboardingFlowHostRun,
  DeviceOnboardingFlowHostSyncOffer,
  DeviceOnboardingFlowHostViewProps,
} from "./types";

type DmkModelId = OnboardingDevice["modelId"];

const openHelp = () => openURL(urls.troubleshootingUSB);
const noop = () => undefined;
const noTracking: ChecksTracking = {
  funnelProps: null,
  trackClick: noop,
  screensFor: () => [],
};

type PauseSetupTracking = Pick<SeededFunnelTracking, "funnelProps" | "trackClick"> &
  Readonly<{ hidden: boolean }>;

const pauseSetupPage = { page: onboardingPages.pauseSetupConfirmation };

/** The Pause setup page while the dialog is open, and a click only for its two buttons. */
function withPauseSetupTracking(
  quitConfirmation: QuitConfirmationModel | null,
  { funnelProps, trackClick, hidden }: PauseSetupTracking,
): QuitConfirmationModel | null {
  if (!quitConfirmation || hidden) return null;
  return {
    ...quitConfirmation,
    screenTracking: funnelProps
      ? onboardingScreen(onboardingPages.pauseSetupConfirmation, funnelProps)
      : null,
    onContinue: () => {
      trackClick(onboardingButtons.continueSetup, pauseSetupPage);
      quitConfirmation.onContinue();
    },
    onDismiss: quitConfirmation.onContinue,
    onLeave: () => {
      trackClick(onboardingButtons.leaveWithoutSaving, pauseSetupPage);
      quitConfirmation.onLeave();
    },
  };
}

function readString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function resolveDmkModelId(
  liveDevice: DeviceOnboardingFlowHostLiveDevice | null,
  contextModelId: DmkModelId | null | undefined,
): DmkModelId | null {
  const liveModelId =
    liveDevice && liveDevice.modelId in ledgerToDmkDeviceIdMap
      ? ledgerToDmkDeviceIdMap[liveDevice.modelId as keyof typeof ledgerToDmkDeviceIdMap]
      : null;
  return liveModelId ?? contextModelId ?? null;
}

/** Keeps the last known model while the live device is between two reads. */
function useDmkModelId(
  liveDevice: DeviceOnboardingFlowHostLiveDevice | null,
  contextModelId: DmkModelId | null | undefined,
): DmkModelId | null {
  const [lastDmkModelId, setLastDmkModelId] = useState<DmkModelId | null>(null);
  const currentDmkModelId = resolveDmkModelId(liveDevice, contextModelId);
  if (currentDmkModelId && currentDmkModelId !== lastDmkModelId) {
    setLastDmkModelId(currentDmkModelId);
  }
  return currentDmkModelId ?? lastDmkModelId;
}

type SheetsInput = Pick<
  FunnelSheets,
  "unlockOpen" | "powerOnOpen" | "reconnect" | "suspendSheets"
> &
  Readonly<{
    dmkModelId: DmkModelId | null;
    deviceName: string;
    productName: string;
    quitConfirmationOpen: boolean;
    updateFlowActive: boolean;
    onQuit: () => void;
  }>;

function toSheets({
  dmkModelId,
  deviceName,
  productName,
  unlockOpen,
  powerOnOpen,
  reconnect,
  suspendSheets,
  quitConfirmationOpen,
  updateFlowActive,
  onQuit,
}: SheetsInput) {
  const unlockSheet =
    unlockOpen && !updateFlowActive && dmkModelId
      ? { deviceModelId: dmkModelId, deviceName }
      : null;
  const powerOnSheet =
    powerOnOpen && !suspendSheets && !quitConfirmationOpen && dmkModelId
      ? { deviceModelId: dmkModelId, deviceName, onQuit }
      : null;
  const reconnectSheet = reconnect
    ? { connection: reconnect, productName, suspendSheets, onQuit, onGetHelp: openHelp }
    : null;
  return { unlockSheet, powerOnSheet, reconnectSheet };
}

function toSetupChecksFor(run: DeviceOnboardingFlowHostRun, osCheck: boolean) {
  if (run.state === null) return null;
  return toSetupChecks(
    {
      checksPaused: run.context?.checksPaused === true,
      genuineFailureKind: readString(run.context?.genuineFailureKind),
      deviceNotGenuine:
        genuineCheckCompleted(run.context) &&
        run.context?.genuineFailureKind === "DEVICE_NOT_GENUINE",
      firmwareVersion: readString(run.context?.firmwareVersion),
      availableFirmwareVersion: readString(run.context?.availableFirmwareVersion),
      skipNeedsConfirmation: run.snapshot?.context.skipNeedsConfirmation === true,
      send: run.send,
    },
    run.state,
    osCheck,
  );
}

function toOnboardingDevice(
  dmkModelId: DmkModelId | null,
  liveDevice: DeviceOnboardingFlowHostLiveDevice | null,
  sheetDevice: FunnelSheets["device"],
  sessionId: string | undefined,
): OnboardingDevice | null {
  if (!dmkModelId) return null;
  return {
    id: liveDevice?.deviceId ?? sessionId ?? "device",
    name: liveDevice?.deviceName ?? sheetDevice?.deviceName ?? null,
    modelId: dmkModelId,
    wired: liveDevice?.wired ?? true,
  };
}

/** The unseeded stage shown in the setup screen, with its hold, continue, and reconnect rules. */
function useUnseededSetup(
  run: DeviceOnboardingFlowHostRun,
  isSeeded: boolean,
  liveDevice: DeviceOnboardingFlowHostLiveDevice | null,
  funnelRecoversDrop: boolean,
  visibleMachineState: string | null,
  resumingSetupChecks: boolean,
) {
  const isUnseeded = run.context?.onboardedOnEntry === false;
  const currentStep = run.context?.currentOnboardingStep ?? null;
  const updateAfterSetup = useLatched(isUnseeded && holdsUpdateUntilSetup(run.snapshot?.context));
  const osCheck = isOsCheckAfterSetup(run.state, isSeeded, updateAfterSetup);
  const reportsRecoveryKey = deviceReportsRecoveryKey(
    run.context?.deviceModelId,
    readString(run.context?.firmwareVersion) ?? "",
  );
  const hasSetupProgress = isSeeded || run.context?.currentSetupStep != null;
  const visibleStage = useUnseededStage({
    unseeded: isUnseeded,
    device: liveDevice,
    machineState: run.state,
    visibleState: visibleMachineState,
    resumingSetupChecks,
    currentStep,
    seeded: isSeeded,
    hasSetupProgress,
    reportsRecoveryKey,
    updateAfterSetup,
    osCheck,
  });

  useContinueChecks(isUnseeded, run.state, run.send);

  const { connect } = run;
  const liveDeviceId = liveDevice?.deviceId;
  const reconnectToLiveDevice = useCallback(() => connect(liveDeviceId), [connect, liveDeviceId]);
  const connection = useSessionReconnect({
    dropped:
      isUnseeded && visibleStage !== null && setupRecoversDrop(run.state, funnelRecoversDrop),
    error: run.error,
    connect: reconnectToLiveDevice,
  });

  return { isUnseeded, osCheck, reportsRecoveryKey, visibleStage, connection };
}

/** The seeded funnel tracking of the host. */
function useFunnelTracking(run: DeviceOnboardingFlowHostRun) {
  const [firmwareUpdateStarted, setFirmwareUpdateStarted] = useState(false);
  const { funnelProps, trackClick, screensFor } = useSeededFunnelTracking({
    machineState: run.state,
    machineContext: run.snapshot?.context ?? null,
    firmwareUpdateStarted,
    platform: FUNNEL_PLATFORM,
  });
  const isUnseeded = run.context?.onboardedOnEntry === false;
  const checksTracking = useMemo<ChecksTracking>(
    () => (isUnseeded ? noTracking : { funnelProps, trackClick, screensFor }),
    [isUnseeded, funnelProps, trackClick, screensFor],
  );
  const markUpdateAccepted = useCallback(() => setFirmwareUpdateStarted(true), []);

  return { funnelProps, trackClick, checksTracking, markUpdateAccepted };
}

type OpenSyncOffer = Readonly<{
  isOpen: boolean;
  phase: SyncOfferPhase;
  activationRun: ReactNode;
  onActivate: () => void;
  onSkip: () => void;
  onQuit: () => void;
  onContinue: () => void;
}>;

function toSyncOffer(
  { isOpen, activationRun, ...screen }: OpenSyncOffer,
  isUnseeded: boolean,
  funnelProps: FunnelProps | null,
): DeviceOnboardingFlowHostSyncOffer | null {
  if (!isOpen) return null;
  return {
    screen: { ...screen, showGlow: isUnseeded, isUnseeded, funnelProps },
    activationRun,
  };
}

/** A failed run shows the retry screen, unless a retry is in flight or another sheet is recovering. */
function showsFailure(
  run: DeviceOnboardingFlowHostRun,
  phase: ReturnType<typeof phaseOf>,
  recovering: boolean,
): boolean {
  const retryInFlight = run.status === "connecting";
  const failed = run.error || (phase === "failed" && !retryInFlight);
  return Boolean(failed) && !recovering;
}

/** Retries through the host's own handler when it has one, else reconnects the run. */
function useRetry(connect: () => void, onRetry?: () => void) {
  return useCallback(() => {
    if (onRetry) {
      onRetry();
    } else {
      connect();
    }
  }, [connect, onRetry]);
}

function useUnseededIntro(
  run: DeviceOnboardingFlowHostRun,
  device: OnboardingDevice | null,
  isUnseeded: boolean,
) {
  const introModelId = isUnseeded && run.state === "awaitingStart" ? device?.modelId : undefined;
  const { liveDevice } = run;
  const languageDevice = useMemo<Device | undefined>(() => {
    if (!liveDevice) return undefined;
    const modelId = liveDevice.modelId as Device["modelId"];
    if (!isSyncOnboardingSupported(modelId)) return undefined;
    return { ...liveDevice, modelId, wired: liveDevice.wired ?? true };
  }, [liveDevice]);
  const languageStep = useDeviceLanguageStep(
    introModelId && !run.error ? languageDevice : undefined,
    run.actorRef?.current,
  );
  return { introModelId, languageStep };
}

function useRecoverRestore(
  { run, restoreDismissal, applyExits, onDismissFunnel, onClose }: DeviceOnboardingFlowHostProps,
  device: OnboardingDevice | null,
): RecoverRestoreWebScreenProps | null {
  const context = run.snapshot?.context;
  const continueRestore = useRecoverRestoreContinue(run.device ? (context ?? null) : null);
  if (
    !device ||
    run.context?.onboardedOnEntry !== false ||
    restoreDismissal.visibleState !== restoreRecoverState
  ) {
    return null;
  }
  return {
    deviceType: device.modelId,
    deviceVersions: context ?? {},
    onClose: restoreDismissal.dismiss,
    onContinue: applyExits ? continueRestore : (onDismissFunnel ?? onClose),
  };
}

export function useDeviceOnboardingFlowHostViewModel(
  props: DeviceOnboardingFlowHostProps,
): DeviceOnboardingFlowHostViewProps {
  const {
    run,
    postSetup,
    restoreDismissal,
    unseededFunnelProps,
    unseededSyncOffered,
    onFinishSyncOffer,
    applyExits = false,
    onClose,
    onRetry,
    onExitToApp,
    onDismissFunnel,
    closeFirmwareHandover,
    updateHost,
  } = props;
  const { t } = useTranslation();
  const { heldBackUpdatePending } = leaveRules(run.context, run.snapshot?.context);
  const onboardedOnEntry = run.context?.onboardedOnEntry ?? null;
  const returningFromFirmwareUpdate = run.context?.returningFromFirmwareUpdate === true;
  const resumingSetupChecks = isResumingSetupChecks({
    machineState: run.state,
    onboardedOnEntry,
    returningFromFirmwareUpdate,
    heldBackUpdatePending,
  });

  const {
    device: sheetDevice,
    unlockOpen,
    powerOnOpen,
    reconnect,
    deviceOffDuringChecks,
    suspendSheets: holdingLockedScreen,
  } = useDeviceOnboardingFunnelSheets({ run, heldBackUpdatePending, resumingSetupChecks });

  const seeded = useFunnelTracking(run);
  // A seeded device keeps the seeded funnel; an unseeded one takes the unseeded funnel instead.
  const checksTracking = useMemo(
    () =>
      unseededFunnelProps ? unseededChecksTracking(unseededFunnelProps) : seeded.checksTracking,
    [unseededFunnelProps, seeded.checksTracking],
  );
  const funnelProps = unseededFunnelProps ?? seeded.funnelProps;

  const isSeeded = onboardedOnEntry === true;
  const { onQuit, quitConfirmation, quitRequested, retryGenuineCheckOnContinue } = useFunnelQuit({
    run,
    resumingSetupChecks,
    applyExits,
    holdingLockedScreen,
    closeFirmwareHandover,
    onExitToApp,
    onDismissFunnel,
    onFallbackClose: onClose,
  });

  const updateFlowActive = updateHost != null && updateHost.updateFlow.phase !== "idle";
  const visibleQuitConfirmation = withPauseSetupTracking(quitConfirmation, {
    funnelProps,
    trackClick: checksTracking.trackClick,
    hidden: updateFlowActive,
  });
  const activeOnQuit = updateFlowActive ? undefined : onQuit;
  const funnelSuspendSheets =
    holdingLockedScreen || quitConfirmation?.isOpen === true || updateFlowActive;
  const screenSuspendSheets = funnelSuspendSheets || powerOnOpen || reconnect !== null;
  const closeLabel = t("common.close");
  const retryLabel = t("common.retry");
  const handleRetry = useRetry(run.connect, onRetry);

  const liveDevice = run.liveDevice;
  const dmkModelId = useDmkModelId(liveDevice, run.snapshot?.context.deviceModelId);
  const deviceName = liveDevice?.deviceName ?? sheetDevice?.deviceName ?? "";
  const onboardingDevice = toOnboardingDevice(
    dmkModelId,
    liveDevice,
    sheetDevice,
    run.device?.sessionId,
  );

  const phase = phaseOf(
    run.state,
    onboardedOnEntry,
    returningFromFirmwareUpdate,
    heldBackUpdatePending,
  );
  const screenState = checksScreenForPhase(
    phase,
    run.state,
    run.context?.checksPaused === true,
    isSeeded,
  );

  const { unlockSheet, powerOnSheet, reconnectSheet } = toSheets({
    dmkModelId,
    deviceName,
    productName: sheetDevice?.productName ?? "",
    unlockOpen,
    powerOnOpen,
    reconnect,
    suspendSheets: funnelSuspendSheets,
    quitConfirmationOpen: quitRequested,
    updateFlowActive,
    onQuit,
  });
  const recoverRestore = useRecoverRestore(props, onboardingDevice);
  const { isUnseeded, osCheck, reportsRecoveryKey, visibleStage, connection } = useUnseededSetup(
    run,
    run.snapshot?.context.isOnboarded === true,
    liveDevice,
    deviceOffDuringChecks,
    restoreDismissal.visibleState,
    resumingSetupChecks,
  );

  const activation = useLedgerSyncActivation();
  const unseededOffer = useUnseededLedgerSyncOffer({
    isOffered: unseededSyncOffered,
    activation,
  });
  const seededOffer = useSeededLedgerSyncOffer({
    isOffered: isSeeded && run.state === "syncOffer",
    onFinish: onFinishSyncOffer,
    activation,
  });
  const syncOffer =
    toSyncOffer(unseededOffer, true, unseededFunnelProps) ?? toSyncOffer(seededOffer, false, null);

  const recoveringDrop = powerOnOpen || reconnect !== null || connection !== null;

  const { introModelId, languageStep } = useUnseededIntro(run, onboardingDevice, isUnseeded);
  const initialRead =
    run.context?.onboardedOnEntry == null &&
    (run.state === null || run.state === "readingState" || run.state === "routing");
  const continueOnDevice =
    run.state === "deviceBusy" && dmkModelId && !screenSuspendSheets && !run.error
      ? {
          isOpen: true,
          deviceModel: deviceOnboardingDeviceModel(dmkModelId),
          deviceName,
          onClose,
        }
      : null;
  const connectingModel: FlowModel = {
    status: "connecting",
    title: initialRead || continueOnDevice ? null : t("deviceOnboarding.connection.connecting"),
    closeLabel,
    onQuit: continueOnDevice ? undefined : activeOnQuit,
    unlockSheet,
    powerOnSheet,
    reconnectSheet,
    suspendSheets: screenSuspendSheets,
    quitConfirmation: visibleQuitConfirmation,
  };

  let model: FlowModel;
  if (showsFailure(run, phase, recoveringDrop || updateFlowActive)) {
    // A dropped session (awaitingSession) has no error but still needs a Retry: without it the
    // retained screen stays up with nothing to act on.
    model = {
      status: "failed",
      title: t("deviceOnboarding.connection.failed"),
      retryLabel,
      closeLabel,
      onRetry: handleRetry,
      onQuit: activeOnQuit,
      quitConfirmation: visibleQuitConfirmation,
    };
  } else if (postSetup?.status === "recoverNewSeed") {
    model = {
      status: "recoverNewSeed",
      recoverNewSeed: {
        ...postSetup.recoverNewSeed,
        suspendSheets: screenSuspendSheets,
        onClose: onQuit,
      },
      quitConfirmation: visibleQuitConfirmation,
    };
  } else if (postSetup) {
    model = postSetup;
  } else if (languageStep.isPending) {
    model = connectingModel;
  } else if (introModelId) {
    model = {
      status: "unseededIntroKaraoke",
      unseededIntroKaraoke: {
        deviceModelId: introModelId,
        funnelProps,
        suspendSheets: funnelSuspendSheets,
        onFinish: () => run.send({ type: "CONTINUE" }),
        onClose: activeOnQuit,
      },
      unlockSheet,
      quitConfirmation: visibleQuitConfirmation,
    };
  } else if (recoverRestore) {
    model = {
      status: "recoverRestore",
      recoverRestore,
      unlockSheet,
      quitConfirmation: visibleQuitConfirmation,
    };
  } else if (onboardingDevice && visibleStage) {
    model = {
      status: "setup",
      setup: {
        device: onboardingDevice,
        stage: visibleStage,
        checks: retryGenuineCheckOnContinue ? null : toSetupChecksFor(run, osCheck),
        reportsRecoveryKey,
        suspendSheets: screenSuspendSheets,
        connection,
        firmwareDeclined: run.snapshot?.context.firmware?.kind === "declined",
        firmwareUpToDate: run.snapshot?.context.firmware?.kind === "upToDate",
        funnelProps,
        onQuit: activeOnQuit,
      },
      unlockSheet,
      powerOnSheet,
      reconnectSheet,
      quitConfirmation: visibleQuitConfirmation,
    };
  } else if (onboardingDevice && screenState && screenState !== "synchronizing") {
    model = {
      status: "checks",
      checks: {
        device: onboardingDevice,
        ...toChecksScreenProps({
          machineState: run.state,
          screenState,
          genuineFailureKind: readString(run.context?.genuineFailureKind),
          inChecksPhase: phase === "checks" || phase === "resumingChecks",
          firmwareVersion: readString(run.context?.firmwareVersion),
          availableFirmwareVersion: readString(run.context?.availableFirmwareVersion),
          firmwareUpToDate: run.context?.firmwareUpToDate === true,
          suspendSheets: screenSuspendSheets,
          updateAfterSetup: run.snapshot?.context.updateAfterSetup === true,
          tracking: checksTracking,
          send: run.send,
          onUpdateAccepted: seeded.markUpdateAccepted,
          onQuit: activeOnQuit,
        }),
      },
      unlockSheet,
      powerOnSheet,
      reconnectSheet,
      quitConfirmation: visibleQuitConfirmation,
    };
  } else {
    model = connectingModel;
  }

  return {
    model,
    continueOnDevice,
    syncOffer,
    updateDialogs: updateHost ?? null,
    languageOffer: languageStep.offer,
  };
}
