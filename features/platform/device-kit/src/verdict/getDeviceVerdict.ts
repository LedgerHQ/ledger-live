export const DeviceVerdicts = {
  NotConnected: "not-connected",
  Locked: "locked",
  UpdateNeeded: "update-needed",
  BatteryLow: "battery-low",
  Ready: "ready",
} as const;

export type DeviceVerdict = (typeof DeviceVerdicts)[keyof typeof DeviceVerdicts];

export const LOW_BATTERY_THRESHOLD_PERCENT = 15;

/** An unknown fact never raises a verdict: the app reads lock and battery only when it can. */
export type DeviceVerdictInput = Readonly<{
  isConnected: boolean;
  isLocked?: boolean;
  isOsTooOld?: boolean;
  batteryPercent?: number;
}>;

/** The highest verdict wins: Not connected, Locked, Update needed, Battery low, then Ready. */
export function getDeviceVerdict({
  isConnected,
  isLocked,
  isOsTooOld,
  batteryPercent,
}: DeviceVerdictInput): DeviceVerdict {
  if (!isConnected) return DeviceVerdicts.NotConnected;
  if (isLocked) return DeviceVerdicts.Locked;
  if (isOsTooOld) return DeviceVerdicts.UpdateNeeded;
  if (batteryPercent !== undefined && batteryPercent < LOW_BATTERY_THRESHOLD_PERCENT) {
    return DeviceVerdicts.BatteryLow;
  }
  return DeviceVerdicts.Ready;
}
