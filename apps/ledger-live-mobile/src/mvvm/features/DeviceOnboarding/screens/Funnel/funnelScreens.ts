import { getDeviceModel } from "@ledgerhq/devices";
import {
  type ChecksTracking,
  type UnseededFunnel,
  phaseOf,
  toChecksError,
  toDeviceUnlockSheetProps,
  toFirmwareUpdate,
  showsUnseededSuccess,
  awaitingSessionAfterFirmwareUpdateState,
} from "@features/flow-device-onboarding";
import {
  isFirmwareCheckFailed,
  isFirmwareUpdateDelegated,
  SeedPath,
} from "@features/platform-device-onboarding";
import { type ChecksScreenProps } from "LLM/features/DeviceOnboarding/screens/Checks";
import { onboardingButtons } from "@features/platform-device-onboarding-analytics";
import { type UnseededFunnelModel } from "./useUnseededFunnelViewModel";
import { type QuitConfirmationModel } from "@features/flow-device-onboarding";
import { type DeviceOnboardingFunnelModel } from "./funnelModel";

export type ScreenCopy = {
  failedTitle: string;
  connectingTitle: string;
  retryLabel: string;
  closeLabel: string;
};

export type ScreenActions = {
  state: string | null;
  liveState: string | null;
  error: string | null;
  device: ChecksScreenProps["device"] | null;
  screenState: ChecksScreenProps["state"] | null;
  phase: ReturnType<typeof phaseOf>;
  unseeded: boolean;
  seedPath: SeedPath | null;
  wasReadOnlyAtEntry: boolean;
  confirmsQuit: boolean;
  suspendSheets: boolean;
  quitConfirmation: QuitConfirmationModel | null;
  copy: ScreenCopy;
  retry: () => void;
  reconnect: () => void;
  leaveFirmwareReconnect: () => void;
  quitOrLeave: () => void;
  leaveFromHeader: () => void;
  requestQuit: () => void;
  closeFirmwareHandover: () => void;
  send: (event: {
    type: "RETRY" | "SKIP" | "CONTINUE" | "CLOSE" | "USER_ACCEPT" | "USER_DECLINE";
  }) => boolean;
  firmwareVersion: string | null;
  availableFirmwareVersion: string | null;
  firmwareUpToDate: boolean;
  genuineFailureKind: string | null;
  tracking: ChecksTracking;
  unseededFunnel: UnseededFunnel | null;
  trackUnseededDone: () => void;
  markUpdateAccepted: () => void;
  /** Wraps a close button's action so it also sends the `close` click. */
  withCloseClick: (quit: () => void) => () => void;
  updateAfterSetup: boolean;
};

export function failedScreen(
  copy: ScreenCopy,
  onRetry: () => void,
  onQuit: () => void,
  quitConfirmation: QuitConfirmationModel | null,
): DeviceOnboardingFunnelModel {
  return {
    status: "failed",
    title: copy.failedTitle,
    retryLabel: copy.retryLabel,
    closeLabel: copy.closeLabel,
    onRetry,
    onQuit,
    quitConfirmation,
  };
}

export function connectingScreen(
  copy: ScreenCopy,
  onQuit: () => void,
  quitConfirmation: QuitConfirmationModel | null,
): DeviceOnboardingFunnelModel {
  return {
    status: "connecting",
    title: copy.connectingTitle,
    closeLabel: copy.closeLabel,
    onQuit,
    quitConfirmation,
  };
}

export function successScreen(actions: ScreenActions): DeviceOnboardingFunnelModel | null {
  if (!showsUnseededSuccess(actions)) {
    return null;
  }
  return {
    status: "unseededSuccessKaraoke",
    unseededSuccessKaraoke: {
      wasReadOnlyAtEntry: actions.wasReadOnlyAtEntry,
      onDone: actions.trackUnseededDone,
    },
    quitConfirmation: null,
  };
}

export function earlyScreen(actions: ScreenActions): DeviceOnboardingFunnelModel | null {
  const { copy, quitConfirmation } = actions;
  if (
    actions.state === awaitingSessionAfterFirmwareUpdateState &&
    actions.phase !== "resumingChecks"
  ) {
    if (actions.error) {
      return failedScreen(
        copy,
        actions.reconnect,
        actions.withCloseClick(actions.leaveFirmwareReconnect),
        quitConfirmation,
      );
    }
    return connectingScreen(
      copy,
      actions.withCloseClick(actions.leaveFirmwareReconnect),
      quitConfirmation,
    );
  }
  if (actions.state === "awaitingSession") {
    return failedScreen(
      copy,
      actions.reconnect,
      actions.withCloseClick(actions.leaveFromHeader),
      quitConfirmation,
    );
  }
  if (!actions.device || !actions.screenState) {
    const quit = actions.withCloseClick(actions.quitOrLeave);
    if (actions.error) return failedScreen(copy, actions.retry, quit, quitConfirmation);
    return connectingScreen(copy, quit, quitConfirmation);
  }
  return null;
}

export function checksQuit(actions: ScreenActions): () => void {
  if (actions.liveState === awaitingSessionAfterFirmwareUpdateState) {
    return actions.leaveFirmwareReconnect;
  }
  if (isFirmwareUpdateDelegated(actions.state)) return actions.closeFirmwareHandover;
  return actions.leaveFromHeader;
}

export function withUnlockSheet(
  built: DeviceOnboardingFunnelModel,
  holdingLockedScreen: boolean,
  locked: boolean,
  device: ScreenActions["device"],
): DeviceOnboardingFunnelModel {
  if (!holdingLockedScreen || !device) return built;
  const unlockSheet = locked ? toDeviceUnlockSheetProps(device) : null;
  if (built.status === "checks") return { ...built, unlockSheet };
  if (built.status === "setup") return { ...built, unlockSheet };
  if (built.status === "recoverRestore") return { ...built, unlockSheet };
  if (built.status === "unseededIntroKaraoke") {
    return {
      ...built,
      unseededIntroKaraoke: { ...built.unseededIntroKaraoke, onFinish: () => false },
      unlockSheet,
    };
  }
  return built;
}

export function productNameOf(modelId: ChecksScreenProps["device"]["modelId"]) {
  return getDeviceModel(modelId).productName || modelId;
}

export type DeviceOffOverlay = Readonly<{
  active: boolean;
  device: ScreenActions["device"];
  quitConfirmationOpen: boolean;
  onQuit: () => void;
  onRetry: (() => void) | null;
}>;

export function checksWhileDeviceOff(
  built: DeviceOnboardingFunnelModel,
  { active, device, quitConfirmationOpen, onQuit, onRetry }: DeviceOffOverlay,
): DeviceOnboardingFunnelModel {
  // The OS check held back until setup shows on Setup: it recovers like the checks screen.
  if (!active || (built.status !== "checks" && built.status !== "setup")) return built;
  if (onRetry) {
    return {
      ...built,
      reconnectSheet: device
        ? {
            connection: { state: "failed", retry: onRetry },
            productName: productNameOf(device.modelId),
            suspendSheets: quitConfirmationOpen,
            onQuit,
          }
        : null,
    };
  }
  return {
    ...built,
    powerOnSheet:
      device && !quitConfirmationOpen ? { ...toDeviceUnlockSheetProps(device), onQuit } : null,
  };
}

export function checksScreen(actions: ScreenActions): DeviceOnboardingFunnelModel {
  const device = actions.device;
  const screenState = actions.screenState;
  if (!device || !screenState) {
    return connectingScreen(
      actions.copy,
      actions.withCloseClick(actions.quitOrLeave),
      actions.quitConfirmation,
    );
  }
  if (actions.unseeded && actions.state === "awaitingStart") {
    return {
      status: "unseededIntroKaraoke",
      unseededIntroKaraoke: {
        deviceModelId: device.modelId,
        funnelProps: actions.unseededFunnel?.props ?? null,
        suspendSheets: actions.suspendSheets,
        onFinish: () => actions.send({ type: "CONTINUE" }),
        onClose: actions.requestQuit,
      },
      unlockSheet: null,
      quitConfirmation: actions.quitConfirmation,
    };
  }
  const startEvent = actions.state === "checks.checksIdle" ? "RETRY" : "CONTINUE";
  const { tracking } = actions;
  return {
    status: "checks",
    quitConfirmation: actions.quitConfirmation,
    unlockSheet: null,
    powerOnSheet: null,
    reconnectSheet: null,
    checks: {
      device,
      suspendSheets: actions.suspendSheets,
      updateAfterSetup: actions.updateAfterSetup,
      state: screenState,
      error: toChecksError(actions.state, actions.genuineFailureKind),
      update:
        actions.phase === "checks"
          ? toFirmwareUpdate(actions.firmwareVersion, actions.availableFirmwareVersion)
          : null,
      firmwareUpToDate: actions.firmwareUpToDate,
      onStart: () => {
        tracking.trackClick(onboardingButtons.initiateGenuineCheck);
        actions.send({ type: startEvent });
      },
      onRetry: () => actions.send({ type: "RETRY" }),
      onSkipFirmwareCheck:
        actions.updateAfterSetup && isFirmwareCheckFailed(actions.state)
          ? () => actions.send({ type: "SKIP" })
          : undefined,
      onCloseSheet: () => actions.send({ type: "CLOSE" }),
      onAcceptUpdate: () => actions.send({ type: "USER_ACCEPT" }),
      onDeclineUpdate: () => {
        tracking.trackClick(onboardingButtons.skipUpdate);
        actions.send({ type: "USER_DECLINE" });
      },
      onUpdatePressed: () => {
        tracking.trackClick(onboardingButtons.continue);
        actions.markUpdateAccepted();
      },
      onInstallUpdate: () => tracking.trackClick(onboardingButtons.installUpdate),
      onUpdateSheetClosed: () => tracking.trackClick(onboardingButtons.close),
      screensFor: tracking.screensFor,
      funnelProps: tracking.funnelProps,
      onContinue:
        actions.state === "checks.checksSucceeded"
          ? () => {
              tracking.trackClick(onboardingButtons.continue);
              actions.send({ type: "CONTINUE" });
            }
          : undefined,
      onQuit: checksQuit(actions),
      onClosePressed: () => tracking.trackClick(onboardingButtons.close),
    },
  };
}

export function restoreDismiss(flow: UnseededFunnelModel | null): (() => void) | null {
  if (flow?.status !== "recoverRestore") return null;
  return flow.dismiss;
}

export function screenForUnseeded(
  flow: UnseededFunnelModel | null,
  actions: Readonly<{
    quitConfirmation: QuitConfirmationModel | null;
    suspendSheets: boolean;
    unseededFunnel: UnseededFunnel | null;
    deviceType: string | null;
    deviceVersion: string | null;
    onSkip: () => void;
    onRemindLater: () => void;
    onOpenLiveApp: () => void;
    onContinueRestore: () => void;
    onClose: () => void;
    onFinish: (sawRecoverPitch: boolean) => void;
  }>,
): DeviceOnboardingFunnelModel | null {
  if (flow?.status === "recoverRestore") {
    return {
      status: "recoverRestore",
      quitConfirmation: actions.quitConfirmation,
      unlockSheet: null,
      recoverRestore: {
        deviceType: actions.deviceType,
        deviceVersion: actions.deviceVersion,
        onClose: flow.dismiss,
        onContinue: actions.onContinueRestore,
      },
    };
  }
  if (flow?.status === "setup") {
    return {
      status: "setup",
      setup: flow.setup,
      quitConfirmation: actions.quitConfirmation,
      unlockSheet: null,
      powerOnSheet: null,
      reconnectSheet: null,
    };
  }
  if (flow?.status === "recoverNewSeed") {
    return {
      status: "recoverNewSeed",
      quitConfirmation: actions.quitConfirmation,
      unlockSheet: null,
      recoverNewSeed: {
        funnel: actions.unseededFunnel,
        suspendSheets: actions.suspendSheets,
        onSkip: actions.onSkip,
        onRemindLater: actions.onRemindLater,
        onOpenLiveApp: actions.onOpenLiveApp,
        onClose: actions.onClose,
      },
    };
  }
  if (flow?.status === "success") {
    const sawRecoverPitch = flow.sawRecoverPitch;
    return {
      status: "success",
      quitConfirmation: actions.quitConfirmation,
      unlockSheet: null,
      success: { onFinish: () => actions.onFinish(sawRecoverPitch) },
    };
  }
  return null;
}
