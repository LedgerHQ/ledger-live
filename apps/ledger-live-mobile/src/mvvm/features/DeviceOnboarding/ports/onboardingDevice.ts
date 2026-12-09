import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { dmkToLedgerDeviceIdMap, ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { OnboardingDevice } from "@features/flow-device-onboarding";

export function toOnboardingDevice(device: Device): OnboardingDevice {
  return {
    id: device.deviceId,
    name: device.deviceName ?? null,
    modelId: ledgerToDmkDeviceIdMap[device.modelId],
    wired: device.wired,
  };
}

export function toLiveDevice(device: OnboardingDevice): Device {
  return {
    deviceId: device.id,
    deviceName: device.name ?? undefined,
    modelId: dmkToLedgerDeviceIdMap[device.modelId],
    wired: device.wired,
  };
}
