import { useCallback, useState } from "react";
import { useAfterDelay } from "@features/flow-device-onboarding";
import { useReconnectWhileDeviceOff } from "LLM/features/DeviceOnboarding/hooks/useReconnectWhileDeviceOff";
import type { DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import {
  canRetryWithoutUser,
  giveUpAfterPowerOnMs,
  powerOnAfterUpdateDelayMs,
} from "LLM/features/DeviceOnboarding/utils/deviceOff";

type Input = Readonly<{
  onboarding: DeviceOnboardingSession;
  deviceOffDuringChecks: boolean;
  waitingForUpdatedDevice: boolean;
}>;

/** Reconnects a device that switched off or rebooted, and tells when to ask the user to help. */
export function useDeviceOffRecovery({
  onboarding,
  deviceOffDuringChecks,
  waitingForUpdatedDevice,
}: Input) {
  const { connect } = onboarding;
  const liveDeviceId = onboarding.liveDevice?.deviceId;
  const reconnect = useCallback(() => connect(), [connect]);
  const reconnectToLiveDevice = useCallback(() => connect(liveDeviceId), [connect, liveDeviceId]);
  useReconnectWhileDeviceOff({
    deviceOff: deviceOffDuringChecks,
    error: onboarding.error,
    connect: reconnectToLiveDevice,
  });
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

  return {
    reconnect,
    reconnectToLiveDevice,
    waitedLongForDeviceAfterUpdate,
    reconnectFailed,
    retryAfterFailure,
  };
}
