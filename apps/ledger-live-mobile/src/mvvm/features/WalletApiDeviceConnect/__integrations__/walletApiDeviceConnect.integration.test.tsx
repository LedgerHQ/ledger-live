import React from "react";
import type { ConnectDeviceIntentResult } from "@features/platform-intent-connect-device";
import { DeviceModelId as DMKDeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { act, render, waitFor } from "@tests/test-renderer";
import { DeviceConnectDrawer, type DeviceConnectRequest } from "../components/DeviceConnectDrawer";

type ExecutorProps = {
  isRequestingToBeOpened?: boolean;
  onDeviceSheetDismissed?: () => void;
  sourceFlow: string;
  analyticsProperties?: Record<string, unknown>;
  deviceConnectionParams: { acceptedDeviceModelIds: DMKDeviceModelId[] };
  deviceInitializationInput: unknown;
  intent: { onResult?: (result: ConnectDeviceIntentResult) => void };
  onIntentJobComplete: () => void;
  onUserCancel: () => void;
};

let mockExecutorProps: ExecutorProps | undefined;

jest.mock("LLM/components/DeviceIntentExecutor", () => {
  const ReactModule = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    buildDeviceInitializationInput: jest.fn(({ appRequest }) =>
      Promise.resolve({ appName: appRequest.appName }),
    ),
    DeviceIntentExecutor: (props: ExecutorProps) => {
      mockExecutorProps = props;
      return ReactModule.createElement(View, { testID: "device-intent-executor" });
    },
  };
});

jest.mock("@features/platform-device-intent", () => ({
  createIntent: jest.fn((definition: unknown, input: unknown, listeners?: object) => ({
    uuid: "connect-intent-1",
    definition,
    input,
    ...listeners,
  })),
}));

const mockIntentResult: ConnectDeviceIntentResult = {
  device: {
    deviceId: "device-1",
    deviceName: "Ledger Stax",
    modelId: DMKDeviceModelId.STAX,
    wired: false,
  },
  appAndVersion: {
    name: "BOLOS",
    version: "1.4.0",
    flags: 0,
  },
};

describe("WalletApiDeviceConnect integration", () => {
  beforeEach(() => {
    mockExecutorProps = undefined;
    jest.clearAllMocks();
  });

  it("mounts DeviceIntentExecutor and settles onSuccess + onClose when onResult and onIntentJobComplete fire", async () => {
    const onSuccess = jest.fn();
    const onCancel = jest.fn();
    const onClose = jest.fn();
    const onDismissed = jest.fn();
    const request: DeviceConnectRequest = {
      appName: "BOLOS",
      devices: ["stax", "europa"],
      allowNonOnboardedDevice: true,
      manifestId: "protect-staging",
      manifestName: "Ledger Recover",
      onSuccess,
      onCancel,
    };

    const { getByTestId } = render(
      <DeviceConnectDrawer request={request} isOpen onClose={onClose} onDismissed={onDismissed} />,
    );

    await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
    expect(mockExecutorProps?.isRequestingToBeOpened).toBe(true);
    expect(mockExecutorProps?.sourceFlow).toBe("wallet_api");
    expect(mockExecutorProps?.analyticsProperties).toEqual({
      manifestId: "protect-staging",
      manifestName: "Ledger Recover",
    });
    expect(mockExecutorProps?.deviceConnectionParams).toEqual({
      acceptedDeviceModelIds: [DMKDeviceModelId.STAX, DMKDeviceModelId.FLEX],
    });

    act(() => {
      mockExecutorProps?.intent.onResult?.(mockIntentResult);
      mockExecutorProps?.onIntentJobComplete();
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
        name: "BOLOS",
        version: "1.4.0",
        flags: 0,
      },
    });
    expect(onCancel).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDismissed).not.toHaveBeenCalled();

    act(() => {
      mockExecutorProps?.onDeviceSheetDismissed?.();
    });

    expect(onDismissed).toHaveBeenCalledTimes(1);
  });

  it("settles onCancel + onClose when the user cancels the drawer", async () => {
    const onSuccess = jest.fn();
    const onCancel = jest.fn();
    const onClose = jest.fn();
    const onDismissed = jest.fn();
    const request: DeviceConnectRequest = {
      manifestId: "protect-staging",
      manifestName: "Ledger Recover",
      onSuccess,
      onCancel,
    };

    const { getByTestId } = render(
      <DeviceConnectDrawer request={request} isOpen onClose={onClose} onDismissed={onDismissed} />,
    );

    await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());

    act(() => {
      mockExecutorProps?.onUserCancel();
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDismissed).not.toHaveBeenCalled();
  });
});
