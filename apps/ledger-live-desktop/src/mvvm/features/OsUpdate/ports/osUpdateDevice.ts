import type { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { Flex, Nano, NanoGen5, Stax } from "@ledgerhq/lumen-ui-react/symbols";
import { dmkToLedgerDeviceIdMap, ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { toDeviceActionModelId } from "@features/platform-device-action-content";
import type { OsUpdateDevice, OsUpdateDeviceModel } from "@features/flow-device-os-update";

function getDeviceSymbolByModelId(modelId: DeviceModelId): OsUpdateDeviceModel["Icon"] {
  switch (modelId) {
    case DeviceModelId.europa:
      return Flex;
    case DeviceModelId.apex:
      return NanoGen5;
    case DeviceModelId.stax:
      return Stax;
    default:
      return Nano;
  }
}

/** The wallet side of a DMK device model, until `@domain/entity-device-model` owns the mapping. */
export function getOsUpdateDeviceModel(modelId: DmkDeviceModelId): OsUpdateDeviceModel {
  const walletModelId = dmkToLedgerDeviceIdMap[modelId];
  return {
    productName: getDeviceModel(walletModelId).productName,
    actionModelId: toDeviceActionModelId(walletModelId),
    analyticsModelId: walletModelId,
    Icon: getDeviceSymbolByModelId(walletModelId),
  };
}

/** Desktop is USB only and `Device.wired` is always false there: stop hardcoding once it supports BLE. */
export const DESKTOP_DEVICES_ARE_WIRED = true;

/** The device the OS update flow opens with, from the device the app is connected to. */
export function toOsUpdateDevice(device: Device): OsUpdateDevice {
  return {
    id: device.deviceId,
    name: device.deviceName ?? null,
    modelId: ledgerToDmkDeviceIdMap[device.modelId],
    wired: DESKTOP_DEVICES_ARE_WIRED,
  };
}
