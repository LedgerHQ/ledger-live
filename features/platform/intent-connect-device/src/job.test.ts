import type {
  DeviceConnectionResult,
  DeviceExtractedContext,
} from "@features/platform-device-intent";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { connectDeviceIntentJob } from "./job";
import type { ConnectDeviceIntentJobState, ConnectDeviceIntentResult } from "./types";

const deviceConnectionResult: DeviceConnectionResult = {
  dmk: null as unknown as DeviceConnectionResult["dmk"],
  sessionId: "session-1",
  connectedDevice: {
    modelId: DeviceModelId.NANO_X,
  } as DeviceConnectionResult["connectedDevice"],
  compatDeviceId: "device-1",
  compatDeviceName: "Device 1",
  compatDeviceWired: true,
};

const deviceExtractedContext: DeviceExtractedContext = {
  currentOsVersion: "1.0.0",
  osUpdateAvailable: false,
  currentAppName: "Ethereum",
  currentAppVersion: "1.10.0",
};

const expectedResult: ConnectDeviceIntentResult = {
  device: {
    deviceId: "device-1",
    deviceName: "Device 1",
    modelId: DeviceModelId.NANO_X,
    wired: true,
  },
  appAndVersion: {
    name: "Ethereum",
    version: "1.10.0",
    flags: 0,
  },
};

describe("connectDeviceIntentJob", () => {
  it("emits connected state, invokes onResult with ConnectDeviceIntentResult, and completes immediately", () => {
    const onResult = jest.fn();
    const states: ConnectDeviceIntentJobState[] = [];
    let completed = false;

    connectDeviceIntentJob({
      deviceConnectionResult,
      deviceExtractedContext,
      input: undefined,
      onResult,
    }).subscribe({
      next: state => states.push(state),
      complete: () => {
        completed = true;
      },
    });

    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(expectedResult);
    expect(states).toEqual([{ type: "connected", result: expectedResult }]);
    expect(completed).toBe(true);
  });
});
