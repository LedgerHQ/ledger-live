import { act, renderHook, waitFor } from "@tests/test-renderer";
import { createIntent } from "@features/platform-device-intent";
import { DeviceModelId as DMKDeviceModelId } from "@ledgerhq/device-management-kit";
import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { buildDeviceInitializationInput } from "LLM/components/DeviceIntentExecutor";
import { useDeviceConnectDrawerViewModel } from "./useDeviceConnectDrawerViewModel";
import type { DeviceConnectRequest } from "./types";

jest.mock("@features/platform-device-intent", () => ({
  createIntent: jest.fn((_def, _input, listeners) => ({
    uuid: "connect-intent-1",
    ...listeners,
  })),
}));

jest.mock("@ledgerhq/live-common/device-action/utils", () => ({
  FlowName: { unknown: "unknown" },
}));

jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(() => Promise.resolve({ appName: "BOLOS" })),
}));

jest.mock("./intentDefinition", () => ({
  connectDeviceIntentPlatformDefinition: { label: "Connect device" },
}));

const mockedBuildInput = jest.mocked(buildDeviceInitializationInput);
const mockedCreateIntent = jest.mocked(createIntent);

const mockAppResult = {
  device: {
    deviceId: "device-1",
    modelId: "stax",
    wired: false,
  },
  appAndVersion: {
    name: "Ethereum",
    version: "1.0.0",
    flags: 0,
  },
} as unknown as AppResult;

function setup(overrides?: Partial<DeviceConnectRequest> & { onClose?: jest.Mock }) {
  const onSuccess = (overrides?.onSuccess as jest.Mock | undefined) ?? jest.fn();
  const onCancel = (overrides?.onCancel as jest.Mock | undefined) ?? jest.fn();
  const onClose = overrides?.onClose ?? jest.fn();

  const request: DeviceConnectRequest = {
    manifestId: "test-manifest",
    manifestName: "Test Manifest",
    ...overrides,
    onSuccess,
    onCancel,
  };

  const utils = renderHook(() => useDeviceConnectDrawerViewModel({ request, onClose }));
  return { ...utils, onSuccess, onCancel, onClose };
}

describe("useDeviceConnectDrawerViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("builds device initialization input with BOLOS fallback and default allowNonOnboardedDevice", async () => {
    const { result } = setup();

    await waitFor(() =>
      expect(result.current.deviceInitializationInput).toEqual({ appName: "BOLOS" }),
    );

    expect(mockedBuildInput).toHaveBeenCalledWith({
      appRequest: {
        appName: "BOLOS",
        allowNonOnboardedDevice: true,
        requireSecureConnection: undefined,
      },
      flow: "unknown",
    });
    expect(mockedCreateIntent).toHaveBeenCalledWith(
      { label: "Connect device" },
      undefined,
      expect.objectContaining({ onResult: expect.any(Function) }),
    );
    expect(result.current.sourceFlow).toBe("wallet_api");
    expect(result.current.analyticsProperties).toEqual({
      manifestId: "test-manifest",
      manifestName: "Test Manifest",
    });
  });

  it("forwards explicit appName, allowNonOnboardedDevice, and requireSecureConnection", async () => {
    const { result } = setup({
      appName: "Ethereum",
      allowNonOnboardedDevice: false,
      requireSecureConnection: true,
    });

    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    expect(mockedBuildInput).toHaveBeenCalledWith({
      appRequest: {
        appName: "Ethereum",
        allowNonOnboardedDevice: false,
        requireSecureConnection: true,
      },
      flow: "unknown",
    });
  });

  it("maps and deduplicates devices to DMK acceptedDeviceModelIds, filtering unknown models", async () => {
    const { result } = setup({
      devices: ["stax", "europa", "stax", "unknown-model"] as DeviceConnectRequest["devices"],
    });

    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    expect(result.current.deviceConnectionParams).toEqual({
      acceptedDeviceModelIds: [DMKDeviceModelId.STAX, DMKDeviceModelId.FLEX],
    });
  });

  it("uses an empty acceptedDeviceModelIds array when devices is undefined or empty", async () => {
    const { result: undefinedResult } = setup({ devices: undefined });
    await waitFor(() => expect(undefinedResult.current.deviceInitializationInput).not.toBeNull());
    expect(undefinedResult.current.deviceConnectionParams).toEqual({
      acceptedDeviceModelIds: [],
    });

    const { result: emptyResult } = setup({ devices: [] });
    await waitFor(() => expect(emptyResult.current.deviceInitializationInput).not.toBeNull());
    expect(emptyResult.current.deviceConnectionParams).toEqual({
      acceptedDeviceModelIds: [],
    });
  });

  it("stores onResult and settles once on onIntentJobComplete, ignoring subsequent cancel", async () => {
    const { result, onSuccess, onCancel, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    const listeners = mockedCreateIntent.mock.calls[0]?.[2] as {
      onResult: (res: AppResult) => void;
    };

    act(() => {
      listeners.onResult(mockAppResult);
    });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    act(() => {
      result.current.onIntentJobComplete();
      result.current.onUserCancel();
      result.current.onIntentJobComplete();
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith(mockAppResult);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("settles with onCancel and closes on user cancel", async () => {
    const { result, onSuccess, onCancel, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    act(() => {
      result.current.onUserCancel();
      result.current.onUserCancel();
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("settles with onCancel and closes when buildDeviceInitializationInput rejects", async () => {
    mockedBuildInput.mockRejectedValueOnce(new Error("init failed"));
    const { onCancel, onClose } = setup();

    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("settles with onCancel and closes on onIntentJobComplete if no result was received", async () => {
    const { result, onSuccess, onCancel, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    act(() => {
      result.current.onIntentJobComplete();
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not re-run device initialization when callback identities change", async () => {
    const onSuccess = jest.fn();
    const onCancel = jest.fn();
    let currentClose = jest.fn();
    const { result, rerender } = renderHook(() =>
      useDeviceConnectDrawerViewModel({
        request: {
          manifestId: "test-manifest",
          manifestName: "Test Manifest",
          onSuccess,
          onCancel,
        },
        onClose: currentClose,
      }),
    );

    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());
    expect(mockedBuildInput).toHaveBeenCalledTimes(1);

    currentClose = jest.fn();
    rerender(undefined);
    expect(mockedBuildInput).toHaveBeenCalledTimes(1);
  });
});
