import { useState } from "react";
import type { DeviceOnboardingSessionDevice } from "@features/platform-device-onboarding";

/**
 * The session has no device while the OS update reboots the device. The screens keep naming the
 * last device they showed, until a new session brings one.
 */
export function useKnownSessionDevice(
  sessionDevice: DeviceOnboardingSessionDevice | null,
): DeviceOnboardingSessionDevice | null {
  const [lastSessionDevice, setLastSessionDevice] = useState(sessionDevice);
  if (sessionDevice && sessionDevice !== lastSessionDevice) setLastSessionDevice(sessionDevice);
  return sessionDevice ?? lastSessionDevice;
}
