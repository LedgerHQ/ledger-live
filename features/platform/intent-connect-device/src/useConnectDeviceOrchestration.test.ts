import { act, renderHook, waitFor } from "@testing-library/react";
import { createIntent } from "@features/platform-device-intent";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { connectDeviceIntentPlatformDefinition } from "./connectDeviceIntentPlatformDefinition";
import type { ConnectDeviceIntentResult } from "./types";
import {
  useConnectDeviceOrchestration,
  type ConnectDeviceOrchestrationRequest,
} from "./useConnectDeviceOrchestration";

jest.mock("@features/platform-device-intent", () => ({
  createIntent: jest.fn((_def, _input, listeners) => ({
    uuid: "connect-intent-1",
    ...listeners,
  })),
}));

const mockedCreateIntent = jest.mocked(createIntent);

const mockResult: ConnectDeviceIntentResult = {
  device: {
    deviceId: "device-1",
    deviceName: "Ledger Stax",
    modelId: DeviceModelId.STAX,
    wired: false,
  },
  appAndVersion: {
    name: "Ethereum",
    version: "1.0.0",
    flags: 0,
  },
};

function setup(
  overrides?: Partial<ConnectDeviceOrchestrationRequest> & {
    isOpen?: boolean;
    onClose?: jest.Mock;
    onDismissed?: jest.Mock;
    buildDeviceInitializationInput?: jest.Mock;
  },
) {
  const onSuccess = (overrides?.onSuccess as jest.Mock | undefined) ?? jest.fn();
  const onCancel = (overrides?.onCancel as jest.Mock | undefined) ?? jest.fn();
  const onClose = overrides?.onClose ?? jest.fn();
  const onDismissed = overrides?.onDismissed ?? jest.fn();
  const buildDeviceInitializationInput =
    overrides?.buildDeviceInitializationInput ??
    jest.fn(() => Promise.resolve({ appName: "BOLOS" }));
  const isOpen = overrides?.isOpen ?? true;

  const request: ConnectDeviceOrchestrationRequest = {
    ...overrides,
    onSuccess,
    onCancel,
  };

  const utils = renderHook(() =>
    useConnectDeviceOrchestration({
      request,
      isOpen,
      buildDeviceInitializationInput,
      onClose,
      onDismissed,
    }),
  );

  return {
    ...utils,
    onSuccess,
    onCancel,
    onClose,
    onDismissed,
    buildDeviceInitializationInput,
  };
}

describe("useConnectDeviceOrchestration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("builds device initialization input with BOLOS fallback and default allowNonOnboardedDevice", async () => {
    const { result, buildDeviceInitializationInput } = setup();

    await waitFor(() =>
      expect(result.current.deviceInitializationInput).toEqual({ appName: "BOLOS" }),
    );

    expect(buildDeviceInitializationInput).toHaveBeenCalledWith({
      appRequest: {
        appName: "BOLOS",
        allowNonOnboardedDevice: true,
        requireSecureConnection: undefined,
      },
    });
    expect(mockedCreateIntent).toHaveBeenCalledWith(
      connectDeviceIntentPlatformDefinition,
      undefined,
      expect.objectContaining({ onResult: expect.any(Function) }),
    );
  });

  it("forwards explicit appName, allowNonOnboardedDevice, and requireSecureConnection", async () => {
    const { result, buildDeviceInitializationInput } = setup({
      appName: "Ethereum",
      allowNonOnboardedDevice: false,
      requireSecureConnection: true,
    });

    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    expect(buildDeviceInitializationInput).toHaveBeenCalledWith({
      appRequest: {
        appName: "Ethereum",
        allowNonOnboardedDevice: false,
        requireSecureConnection: true,
      },
    });
  });

  it("deduplicates acceptedDeviceModelIds", async () => {
    const { result } = setup({
      acceptedDeviceModelIds: [DeviceModelId.STAX, DeviceModelId.FLEX, DeviceModelId.STAX],
    });

    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    expect(result.current.deviceConnectionParams).toEqual({
      acceptedDeviceModelIds: [DeviceModelId.STAX, DeviceModelId.FLEX],
    });
  });

  it("uses an empty acceptedDeviceModelIds array when omitted or empty", async () => {
    const { result: undefinedResult } = setup({ acceptedDeviceModelIds: undefined });
    await waitFor(() => expect(undefinedResult.current.deviceInitializationInput).not.toBeNull());
    expect(undefinedResult.current.deviceConnectionParams).toEqual({
      acceptedDeviceModelIds: [],
    });

    const { result: emptyResult } = setup({ acceptedDeviceModelIds: [] });
    await waitFor(() => expect(emptyResult.current.deviceInitializationInput).not.toBeNull());
    expect(emptyResult.current.deviceConnectionParams).toEqual({
      acceptedDeviceModelIds: [],
    });
  });

  it("stores onResult and settles once on onIntentJobComplete, ignoring subsequent cancel", async () => {
    const { result, onSuccess, onCancel, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    const listeners = mockedCreateIntent.mock.calls[0]?.[2] as {
      onResult: (res: ConnectDeviceIntentResult) => void;
    };

    act(() => {
      listeners.onResult(mockResult);
    });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    act(() => {
      result.current.onIntentJobComplete();
      result.current.onUserCancel();
      result.current.onIntentJobComplete();
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith(mockResult);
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
    const buildDeviceInitializationInput = jest.fn(() => Promise.reject(new Error("init failed")));
    const { onCancel, onClose } = setup({ buildDeviceInitializationInput });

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

  it("calls onDismissed immediately when closed before DeviceIntentExecutor has mounted", () => {
    const onDismissed = jest.fn();
    const pendingInit = jest.fn(() => new Promise(() => undefined));
    setup({ isOpen: false, onDismissed, buildDeviceInitializationInput: pendingInit });

    expect(onDismissed).toHaveBeenCalledTimes(1);
  });

  it("does not re-run device initialization when callback identities change", async () => {
    const onSuccess = jest.fn();
    const onCancel = jest.fn();
    const onDismissed = jest.fn();
    const buildInput = jest.fn(() => Promise.resolve({ appName: "BOLOS" }));
    let currentClose = jest.fn();

    const { result, rerender } = renderHook(() =>
      useConnectDeviceOrchestration({
        request: { onSuccess, onCancel },
        isOpen: true,
        buildDeviceInitializationInput: buildInput,
        onClose: currentClose,
        onDismissed,
      }),
    );

    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());
    expect(buildInput).toHaveBeenCalledTimes(1);

    currentClose = jest.fn();
    rerender();
    expect(buildInput).toHaveBeenCalledTimes(1);
  });
});
