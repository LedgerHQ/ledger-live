import { useCallback, useState } from "react";
import { getDeviceModel, type DeviceModelId } from "@ledgerhq/devices";
import { asChecksState } from "@features/platform-device-onboarding";
import {
  awaitingSessionAfterFirmwareUpdateState,
  deviceLockedState,
  isDeviceOffWhileHeld,
  isHoldingLockedScreen,
  isResumingChecks,
  nextHeldState,
  reconnectTimeoutMs,
  useAfterDelay,
  useReconnectWhileDeviceOff,
  type HeldState,
  type SessionReconnect,
} from "@features/flow-device-onboarding";
import { toDeviceActionModelId } from "@features/platform-device-action-content";
import type { DeviceOnboardingFlowHostRun } from "../../components/DeviceOnboardingFlowHost/types";

type Input = Readonly<{
  run: DeviceOnboardingFlowHostRun;
  heldBackUpdatePending: boolean;
  resumingSetupChecks: boolean;
}>;

export type FunnelSheetDevice = Readonly<{
  deviceModelId: ReturnType<typeof toDeviceActionModelId>;
  productName: string;
  deviceName?: string;
}>;

export type FunnelSheets = Readonly<{
  device: FunnelSheetDevice | null;
  unlockOpen: boolean;
  powerOnOpen: boolean;
  reconnect: SessionReconnect | null;
  deviceOffDuringChecks: boolean;
  holdingLockedScreen: boolean;
  /** The unlock sheet comes first: the others stay hidden while the device is locked. */
  suspendSheets: boolean;
}>;

function holdsChecks(machineState: string | null): boolean {
  return asChecksState(machineState)?.startsWith("checks.") === true;
}

/** Which sheet stands over the funnel for the run: the device lock, a device that dropped during the checks, or a failed reconnection. */
export function useDeviceOnboardingFunnelSheets({
  run,
  heldBackUpdatePending,
  resumingSetupChecks,
}: Input): FunnelSheets {
  const { state: machineState, context, liveDevice, status, error, connect } = run;
  const [heldState, setHeldState] = useState<HeldState | null>(null);

  const locked = machineState === deviceLockedState;
  const holdingLockedScreen = isHoldingLockedScreen(machineState, heldState);
  const deviceOffDuringChecks = isDeviceOffWhileHeld({
    machineState,
    held: heldState,
    onboardedOnEntry: context?.onboardedOnEntry ?? null,
    hasLiveDevice: liveDevice !== null,
    returningFromFirmwareUpdate: context?.returningFromFirmwareUpdate === true,
    heldBackUpdatePending,
  });
  const holdsScreen =
    holdsChecks(machineState) ||
    isResumingChecks({
      machineState,
      onboardedOnEntry: context?.onboardedOnEntry ?? null,
      returningFromFirmwareUpdate: context?.returningFromFirmwareUpdate === true,
      heldBackUpdatePending,
    });
  const nextHeld = nextHeldState(
    heldState,
    machineState,
    holdingLockedScreen || deviceOffDuringChecks,
    holdsScreen,
  );
  if (nextHeld !== heldState) setHeldState(nextHeld);

  const waitingForUpdatedDevice = machineState === awaitingSessionAfterFirmwareUpdateState;
  const reconnection = useReconnectWhileDeviceOff({
    deviceOff: deviceOffDuringChecks,
    expectedDevice: liveDevice,
    connect: device => connect(device.deviceId),
    connectionPending: status === "connecting" && error === null,
    // Any connection error is for the user to act on: the failed sheet offers Try again.
    requiresUserRetry: error !== null,
  });
  const [updateWaitAttempt, setUpdateWaitAttempt] = useState(0);
  const updateReconnectTimedOut = useAfterDelay(
    waitingForUpdatedDevice,
    reconnectTimeoutMs,
    updateWaitAttempt,
  );
  const waitingForDevice =
    deviceOffDuringChecks || (waitingForUpdatedDevice && !resumingSetupChecks);
  const reconnectFailed =
    (deviceOffDuringChecks && (reconnection.timedOut || error !== null)) ||
    (waitingForUpdatedDevice && (updateReconnectTimedOut || error !== null));
  const retry = useCallback(() => {
    if (waitingForUpdatedDevice) {
      setUpdateWaitAttempt(attempt => attempt + 1);
      connect();
    } else {
      reconnection.retry();
    }
  }, [connect, reconnection, waitingForUpdatedDevice]);

  const device: FunnelSheetDevice | null =
    liveDevice === null
      ? null
      : {
          deviceModelId: toDeviceActionModelId(liveDevice.modelId),
          productName: getDeviceModel(liveDevice.modelId as DeviceModelId).productName,
          deviceName: liveDevice.deviceName ?? undefined,
        };

  return {
    device,
    unlockOpen: locked && device !== null,
    powerOnOpen: waitingForDevice && !reconnectFailed && device !== null,
    reconnect: reconnectFailed ? { state: "failed", retry } : null,
    deviceOffDuringChecks,
    holdingLockedScreen,
    suspendSheets: holdingLockedScreen,
  };
}
