export const DeviceVerdicts = {
  Dropped: "dropped",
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
  /** Tells a dropped device (PRD D20) from the state where nothing is connected. */
  hasOtherConnectedDevices?: boolean;
  isLocked?: boolean;
  isOsTooOld?: boolean;
  batteryPercent?: number;
}>;

/**
 * The highest verdict wins: Dropped or Not connected, Locked, Update needed, Battery low, then
 * Ready.
 */
export function getDeviceVerdict({
  isConnected,
  hasOtherConnectedDevices,
  isLocked,
  isOsTooOld,
  batteryPercent,
}: DeviceVerdictInput): DeviceVerdict {
  if (!isConnected) {
    return hasOtherConnectedDevices ? DeviceVerdicts.Dropped : DeviceVerdicts.NotConnected;
  }
  if (isLocked) return DeviceVerdicts.Locked;
  if (isOsTooOld) return DeviceVerdicts.UpdateNeeded;
  if (batteryPercent !== undefined && batteryPercent < LOW_BATTERY_THRESHOLD_PERCENT) {
    return DeviceVerdicts.BatteryLow;
  }
  return DeviceVerdicts.Ready;
}
