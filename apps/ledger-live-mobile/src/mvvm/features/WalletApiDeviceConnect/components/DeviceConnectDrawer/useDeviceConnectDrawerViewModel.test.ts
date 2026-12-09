import { act, renderHook, waitFor } from "@tests/test-renderer";
import { createIntent } from "@features/platform-device-intent";
import type { ConnectDeviceIntentResult } from "@features/platform-intent-connect-device";
import { DeviceModelId as DMKDeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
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

const mockedBuildInput = jest.mocked(buildDeviceInitializationInput);
const mockedCreateIntent = jest.mocked(createIntent);

const mockIntentResult: ConnectDeviceIntentResult = {
  device: {
    deviceId: "device-1",
    deviceName: "Ledger Stax",
    modelId: DMKDeviceModelId.STAX,
    wired: false,
  },
  appAndVersion: {
    name: "Ethereum",
    version: "1.0.0",
    flags: 0,
  },
};

function setup(
  overrides?: Partial<DeviceConnectRequest> & {
    isOpen?: boolean;
    onClose?: jest.Mock;
    onDismissed?: jest.Mock;
  },
) {
  const onSuccess = (overrides?.onSuccess as jest.Mock | undefined) ?? jest.fn();
  const onCancel = (overrides?.onCancel as jest.Mock | undefined) ?? jest.fn();
  const onClose = overrides?.onClose ?? jest.fn();
  const onDismissed = overrides?.onDismissed ?? jest.fn();
  const isOpen = overrides?.isOpen ?? true;

  const request: DeviceConnectRequest = {
    manifestId: "test-manifest",
    manifestName: "Test Manifest",
    ...overrides,
    onSuccess,
    onCancel,
  };

  const utils = renderHook(() =>
    useDeviceConnectDrawerViewModel({ request, isOpen, onClose, onDismissed }),
  );
  return { ...utils, onSuccess, onCancel, onClose, onDismissed };
}

describe("useDeviceConnectDrawerViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("wires buildDeviceInitializationInput with FlowName.unknown and exposes wallet_api analytics", async () => {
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
    expect(result.current.sourceFlow).toBe("wallet_api");
    expect(result.current.analyticsProperties).toEqual({
      manifestId: "test-manifest",
      manifestName: "Test Manifest",
    });
  });

  it("maps legacy device model ids to DMK acceptedDeviceModelIds, filtering unknown models", async () => {
    const { result } = setup({
      devices: ["stax", "europa", "stax", "unknown-model"] as DeviceConnectRequest["devices"],
    });

    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    expect(result.current.deviceConnectionParams).toEqual({
      acceptedDeviceModelIds: [DMKDeviceModelId.STAX, DMKDeviceModelId.FLEX],
    });
  });

  it("maps ConnectDeviceIntentResult to legacy AppResult on completion", async () => {
    const { result, onSuccess, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    const listeners = mockedCreateIntent.mock.calls[0]?.[2] as {
      onResult: (res: ConnectDeviceIntentResult) => void;
    };

    act(() => {
      listeners.onResult(mockIntentResult);
      result.current.onIntentJobComplete();
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith({
      device: {
        deviceId: "device-1",
        deviceName: "Ledger Stax",
        modelId: DeviceModelId.stax,
        wired: false,
      },
      appAndVersion: {
        name: "Ethereum",
        version: "1.0.0",
        flags: 0,
      },
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
