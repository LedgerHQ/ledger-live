import { renderHook } from "@tests/test-renderer";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { useExitReadOnlyModeOnDeviceConnected } from "./useExitReadOnlyModeOnDeviceConnected";

const dispatch = jest.fn();
jest.mock("~/context/hooks", () => {
  const actual = jest.requireActual<typeof import("~/context/hooks")>("~/context/hooks");
  return {
    ...actual,
    useDispatch: () => dispatch,
  };
});

jest.mock("~/actions/settings", () => ({
  exitReadOnlyMode: jest.fn((source: string) => ({ type: "exitReadOnlyMode", payload: source })),
}));

const device = { modelId: "stax" } as Device;
const onboardedDeviceInfo = { onboarded: true, isBootloader: false } as DeviceInfo;
const unseededDeviceInfo = { onboarded: false, isBootloader: false } as DeviceInfo;
const bootloaderDeviceInfo = { onboarded: true, isBootloader: true } as DeviceInfo;

const exitAction = (source: string) => ({ type: "exitReadOnlyMode", payload: source });

describe("useExitReadOnlyModeOnDeviceConnected", () => {
  beforeEach(() => {
    dispatch.mockClear();
  });

  it("exits read-only mode with the given source once an onboarded device is connected", () => {
    renderHook(() =>
      useExitReadOnlyModeOnDeviceConnected({
        device,
        deviceInfo: onboardedDeviceInfo,
        readOnlyModeExitSource: "wallet_sync",
      }),
    );

    expect(dispatch).toHaveBeenCalledWith(exitAction("wallet_sync"));
  });

  it("does not exit for an unseeded device", () => {
    renderHook(() =>
      useExitReadOnlyModeOnDeviceConnected({
        device,
        deviceInfo: unseededDeviceInfo,
        readOnlyModeExitSource: "device_connection",
      }),
    );

    expect(dispatch).not.toHaveBeenCalled();
  });

  it("does not exit for a device in bootloader mode even when the action succeeds", () => {
    renderHook(() =>
      useExitReadOnlyModeOnDeviceConnected({
        device,
        deviceInfo: bootloaderDeviceInfo,
        isSuccess: true,
        readOnlyModeExitSource: "device_connection",
      }),
    );

    expect(dispatch).not.toHaveBeenCalled();
  });

  it("does not exit for an unseeded device even when the action succeeds", () => {
    renderHook(() =>
      useExitReadOnlyModeOnDeviceConnected({
        device,
        deviceInfo: unseededDeviceInfo,
        isSuccess: true,
        readOnlyModeExitSource: "device_connection",
      }),
    );

    expect(dispatch).not.toHaveBeenCalled();
  });

  it("does not exit without a device", () => {
    renderHook(() =>
      useExitReadOnlyModeOnDeviceConnected({
        device: undefined,
        deviceInfo: onboardedDeviceInfo,
        readOnlyModeExitSource: "device_connection",
      }),
    );

    expect(dispatch).not.toHaveBeenCalled();
  });

  it("does not exit when the flow keeps read-only mode", () => {
    renderHook(() =>
      useExitReadOnlyModeOnDeviceConnected({
        device,
        deviceInfo: onboardedDeviceInfo,
        isSuccess: true,
        readOnlyModeExitSource: "seeded_onboarding",
        keepReadOnlyMode: true,
      }),
    );

    expect(dispatch).not.toHaveBeenCalled();
  });

  it("exits on success even when the action never reported deviceInfo", () => {
    renderHook(() =>
      useExitReadOnlyModeOnDeviceConnected({
        device,
        deviceInfo: undefined,
        isSuccess: true,
        readOnlyModeExitSource: "device_connection",
      }),
    );

    expect(dispatch).toHaveBeenCalledWith(exitAction("device_connection"));
  });

  it("does not exit on success when deviceInfo was previously observed as unseeded and later cleared", () => {
    let deviceInfo: DeviceInfo | undefined = unseededDeviceInfo;
    let isSuccess = false;
    const { rerender } = renderHook(() =>
      useExitReadOnlyModeOnDeviceConnected({
        device,
        deviceInfo,
        isSuccess,
        readOnlyModeExitSource: "device_connection",
      }),
    );

    deviceInfo = undefined;
    isSuccess = true;
    rerender({});

    expect(dispatch).not.toHaveBeenCalled();
  });

  it("does not exit on success when allowSuccessFallback is false and deviceInfo is missing", () => {
    renderHook(() =>
      useExitReadOnlyModeOnDeviceConnected({
        device,
        deviceInfo: undefined,
        isSuccess: true,
        allowSuccessFallback: false,
        readOnlyModeExitSource: "device_connection",
      }),
    );

    expect(dispatch).not.toHaveBeenCalled();
  });
});
