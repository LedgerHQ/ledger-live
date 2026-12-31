import { configureStore } from "@reduxjs/toolkit";
import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo, DeviceModelInfo } from "@ledgerhq/types-live";
import { track } from "@shared/analytics";
import { READ_ONLY_MODE_EXITED_EVENT } from "@features/platform-device-onboarding-analytics";
import { forgetDebugDevices } from "~/renderer/actions/debugSettings";
import {
  fetchSettings,
  saveSettings,
  setLastOnboardedDevice,
  setLastSeenDeviceInfo,
} from "~/renderer/actions/settings";
import { updateIdentify } from "~/renderer/analytics/segment";
import reducers from "~/renderer/reducers";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";
import { readOnlyModeAnalyticsMiddleware } from "../readOnlyModeAnalytics";

jest.mock("@shared/analytics", () => ({
  track: jest.fn(),
}));

jest.mock("~/renderer/analytics/segment", () => ({
  updateIdentify: jest.fn(),
}));

const VALID_DEVICE: Device = {
  deviceId: "device-1",
  modelId: DeviceModelId.stax,
  wired: true,
};

const VALID_LAST_SEEN_DEVICE: DeviceModelInfo = {
  modelId: DeviceModelId.nanoX,
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  deviceInfo: {} as DeviceInfo,
  apps: [],
};

const createTestStore = () =>
  configureStore({
    reducer: reducers,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
      }).concat(readOnlyModeAnalyticsMiddleware),
  });

describe("readOnlyModeAnalyticsMiddleware (LWD)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should track readonly_mode_exited with meta source and identify once on SET_LAST_ONBOARDED_DEVICE", () => {
    const store = createTestStore();
    expect(hasOnboardedDeviceSelector(store.getState())).toBe(false);

    store.dispatch(setLastOnboardedDevice(VALID_DEVICE, "seeded_onboarding"));

    expect(hasOnboardedDeviceSelector(store.getState())).toBe(true);
    expect(store.getState().settings.hasLeftReadOnlyMode).toBe(true);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(READ_ONLY_MODE_EXITED_EVENT, {
      source: "seeded_onboarding",
    });
    expect(updateIdentify).toHaveBeenCalledTimes(1);

    store.dispatch(
      setLastSeenDeviceInfo({
        lastSeenDevice: VALID_LAST_SEEN_DEVICE,
        latestFirmware: null,
        source: "device_connection",
      }),
    );

    expect(track).toHaveBeenCalledTimes(1);
    expect(updateIdentify).toHaveBeenCalledTimes(1);
  });

  it("should not exit read-only mode when SET_LAST_ONBOARDED_DEVICE receives null", () => {
    const store = createTestStore();

    store.dispatch(setLastOnboardedDevice(null, "wallet_sync"));

    expect(hasOnboardedDeviceSelector(store.getState())).toBe(false);
    expect(store.getState().settings.hasLeftReadOnlyMode).toBe(false);
    expect(track).not.toHaveBeenCalled();
    expect(updateIdentify).not.toHaveBeenCalled();
  });

  it("should not exit read-only mode when LAST_SEEN_DEVICE_INFO has an unrecognized modelId", () => {
    const store = createTestStore();
    const invalidDevice: DeviceModelInfo = {
      ...VALID_LAST_SEEN_DEVICE,
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      modelId: "unknownModel" as DeviceModelId,
    };

    store.dispatch(
      setLastSeenDeviceInfo({
        lastSeenDevice: invalidDevice,
        latestFirmware: null,
        source: "device_connection",
      }),
    );

    expect(hasOnboardedDeviceSelector(store.getState())).toBe(false);
    expect(store.getState().settings.hasLeftReadOnlyMode).toBe(false);
    expect(track).not.toHaveBeenCalled();
    expect(updateIdentify).not.toHaveBeenCalled();
  });

  it("should keep hasLeftReadOnlyMode true when saveSettings tries to set it back to false", () => {
    const store = createTestStore();

    store.dispatch(setLastOnboardedDevice(VALID_DEVICE, "wallet_sync"));
    expect(store.getState().settings.hasLeftReadOnlyMode).toBe(true);

    store.dispatch(saveSettings({ hasLeftReadOnlyMode: false }));
    expect(store.getState().settings.hasLeftReadOnlyMode).toBe(true);
    expect(hasOnboardedDeviceSelector(store.getState())).toBe(true);
  });

  it("should silently migrate existing users on FETCH_SETTINGS without tracking readonly_mode_exited", () => {
    const store = createTestStore();

    store.dispatch(
      fetchSettings({
        ...store.getState().settings,
        lastSeenDevice: VALID_LAST_SEEN_DEVICE,
      }),
    );

    expect(store.getState().settings.hasLeftReadOnlyMode).toBe(true);
    expect(hasOnboardedDeviceSelector(store.getState())).toBe(true);
    expect(track).not.toHaveBeenCalled();
    expect(updateIdentify).not.toHaveBeenCalled();
  });

  it("should reset hasLeftReadOnlyMode on forgetDebugDevices without tracking readonly_mode_exited", () => {
    const store = createTestStore();

    store.dispatch(setLastOnboardedDevice(VALID_DEVICE, "sync_onboarding"));
    jest.clearAllMocks();

    store.dispatch(forgetDebugDevices());

    expect(store.getState().settings.hasLeftReadOnlyMode).toBe(false);
    expect(hasOnboardedDeviceSelector(store.getState())).toBe(false);
    expect(track).not.toHaveBeenCalled();
    expect(updateIdentify).not.toHaveBeenCalled();
  });

  it("should map sourceFlow ledger_sync to wallet_sync on LAST_SEEN_DEVICE_INFO", () => {
    const store = createTestStore();

    store.dispatch(
      setLastSeenDeviceInfo({
        lastSeenDevice: VALID_LAST_SEEN_DEVICE,
        latestFirmware: null,
        sourceFlow: "ledger_sync",
      }),
    );

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(READ_ONLY_MODE_EXITED_EVENT, {
      source: "wallet_sync",
    });
    expect(updateIdentify).toHaveBeenCalledTimes(1);
  });

  it("should map non-ledger_sync sourceFlow to device_connection on LAST_SEEN_DEVICE_INFO", () => {
    const store = createTestStore();

    store.dispatch(
      setLastSeenDeviceInfo({
        lastSeenDevice: VALID_LAST_SEEN_DEVICE,
        latestFirmware: null,
        sourceFlow: "send",
      }),
    );

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(READ_ONLY_MODE_EXITED_EVENT, {
      source: "device_connection",
    });
    expect(updateIdentify).toHaveBeenCalledTimes(1);
  });

  it("should prefer explicit source over sourceFlow when both are provided", () => {
    const store = createTestStore();

    store.dispatch(
      setLastSeenDeviceInfo({
        lastSeenDevice: VALID_LAST_SEEN_DEVICE,
        latestFirmware: null,
        source: "sync_onboarding",
        sourceFlow: "ledger_sync",
      }),
    );

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(READ_ONLY_MODE_EXITED_EVENT, {
      source: "sync_onboarding",
    });
    expect(updateIdentify).toHaveBeenCalledTimes(1);
  });
});
