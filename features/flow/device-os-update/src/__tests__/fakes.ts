// oxlint-disable typescript/consistent-type-assertions
import { configureStore } from "@reduxjs/toolkit";
import { DeviceModelId, type DeviceManagementKit } from "@ledgerhq/device-management-kit";
import deviceOsUpdate, { type DeviceOsUpdateState } from "@domain/entity-device-os-update";
import type { OsUpdateDeviceModel } from "../types/OsUpdateDeviceModel";
import type { OsUpdatePorts } from "../types/OsUpdatePorts";

const PRODUCT_NAMES: Record<DeviceModelId, string> = {
  [DeviceModelId.NANO_S]: "Ledger Nano S",
  [DeviceModelId.NANO_SP]: "Ledger Nano S Plus",
  [DeviceModelId.NANO_X]: "Ledger Nano X",
  [DeviceModelId.STAX]: "Ledger Stax",
  [DeviceModelId.FLEX]: "Ledger Flex",
  [DeviceModelId.APEX]: "Ledger Nano Gen5",
};
const ANALYTICS_MODEL_IDS: Record<DeviceModelId, string> = {
  [DeviceModelId.NANO_S]: "nanoS",
  [DeviceModelId.NANO_SP]: "nanoSP",
  [DeviceModelId.NANO_X]: "nanoX",
  [DeviceModelId.STAX]: "stax",
  [DeviceModelId.FLEX]: "europa",
  [DeviceModelId.APEX]: "apex",
};

function FakeDeviceIcon() {
  return null;
}

export function fakeDeviceModel(modelId: DeviceModelId): OsUpdateDeviceModel {
  const analyticsModelId = ANALYTICS_MODEL_IDS[modelId];
  return {
    productName: PRODUCT_NAMES[modelId],
    actionModelId: analyticsModelId as OsUpdateDeviceModel["actionModelId"],
    analyticsModelId,
    Icon: FakeDeviceIcon,
  };
}

export function createFakePorts(overrides: Partial<OsUpdatePorts> = {}): OsUpdatePorts {
  return {
    dmk: { listConnectedDevices: jest.fn(() => []) } as unknown as DeviceManagementKit,
    backupStorage: { getBackup: jest.fn(), saveBackup: jest.fn(), removeBackup: jest.fn() },
    getDeviceModel: fakeDeviceModel,
    getLastSeenOsVersion: () => undefined,
    keepScreenAwake: jest.fn(() => jest.fn()),
    openUrl: jest.fn(),
    openSupport: jest.fn(),
    renderReleaseNotes: jest.fn(() => null),
    ...overrides,
  };
}

export function createTestStore(deviceOsUpdateState?: Partial<DeviceOsUpdateState>) {
  return configureStore({
    reducer: { deviceOsUpdate },
    preloadedState: deviceOsUpdateState
      ? { deviceOsUpdate: { osUpdates: [], hasBackup: false, ...deviceOsUpdateState } }
      : undefined,
  });
}
