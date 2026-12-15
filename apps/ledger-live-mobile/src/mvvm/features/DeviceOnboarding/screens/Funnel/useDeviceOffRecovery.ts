import { useCallback, useState } from "react";
import { useAfterDelay, useReconnectWhileDeviceOff } from "@features/flow-device-onboarding";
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
  const { timedOut: deviceOffTimedOut, retry: retryDeviceOff } = useReconnectWhileDeviceOff({
    deviceOff: deviceOffDuringChecks,
    expectedDevice: onboarding.liveDevice,
    connect: device => connect(device.deviceId),
    connectionPending: onboarding.status === "connecting" && onboarding.error === null,
    requiresUserRetry: onboarding.error !== null && !canRetryWithoutUser(onboarding.error),
  });
  const waitedLongForDeviceAfterUpdate = useAfterDelay(
    waitingForUpdatedDevice,
    powerOnAfterUpdateDelayMs,
  );
  const [waitAttempt, setWaitAttempt] = useState(0);
  const updateReconnectTimedOut = useAfterDelay(
    waitedLongForDeviceAfterUpdate,
    giveUpAfterPowerOnMs,
    waitAttempt,
  );
  const reconnectFailed =
    deviceOffTimedOut ||
    updateReconnectTimedOut ||
    (onboarding.error !== null &&
      (waitingForUpdatedDevice ||
        (deviceOffDuringChecks && !canRetryWithoutUser(onboarding.error))));
  const retryAfterFailure = useCallback(() => {
    if (waitingForUpdatedDevice) {
      setWaitAttempt(previous => previous + 1);
      reconnect();
    } else {
      retryDeviceOff();
    }
  }, [reconnect, retryDeviceOff, waitingForUpdatedDevice]);

  return {
    reconnect,
    reconnectToLiveDevice,
    waitedLongForDeviceAfterUpdate,
    reconnectFailed,
    retryAfterFailure,
  };
}
