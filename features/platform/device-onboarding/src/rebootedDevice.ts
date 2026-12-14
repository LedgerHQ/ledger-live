import type { OnboardingDevice } from "./runTypes";

const oldDefaultBleName = /^(Ledger|Nano) .* [0-9A-Fa-f]{4}$/;
const newDefaultBleName = /^[0-9A-Fa-f]{4}$/;

function isSameBleName(before: string | null | undefined, after: string | null | undefined) {
  if (!before || !after) return false;
  if (before === after) return true;
  return oldDefaultBleName.test(before) && newDefaultBleName.test(after) && before.endsWith(after);
}

/** The OS update reboot changes the BLE address, the advertised name and the USB id. */
export function isRebootedDevice(before: OnboardingDevice, after: OnboardingDevice): boolean {
  if (before.modelId !== after.modelId) return false;
  if (before.wired && after.wired) return true;
  return before.deviceId === after.deviceId || isSameBleName(before.deviceName, after.deviceName);
}
