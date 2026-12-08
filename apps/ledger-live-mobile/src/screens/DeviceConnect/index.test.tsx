import React from "react";
import { act } from "@testing-library/react-native";
import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import type { Result as ManagerResult } from "@ledgerhq/live-common/hw/actions/manager";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { render } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import DeviceConnect, { deviceConnectHeaderOptions } from "./index";

const mockConnectAppAction = { __type: "connectAppAction" };
const mockConnectManagerAction = { __type: "connectManagerAction" };
const mockUseAppDeviceAction = jest.fn((_args?: unknown) => mockConnectAppAction);
const mockUseManagerDeviceAction = jest.fn(() => mockConnectManagerAction);

jest.mock("~/hooks/deviceActions", () => ({
  useAppDeviceAction: (args: unknown) => mockUseAppDeviceAction(args),
  useManagerDeviceAction: () => mockUseManagerDeviceAction(),
}));

type MockSelectDeviceProps = {
  onSelect: (device: Device) => void;
  stopBleScanning: boolean;
  requestToSetHeaderOptions: (request: {
    type: "set" | "clean";
    options?: { headerLeft?: () => React.ReactNode; headerRight?: () => React.ReactNode };
  }) => void;
};

type MockDeviceActionModalProps = {
  action: unknown;
  device: Device | null | undefined;
  onResult?: (result: unknown) => void;
  onClose?: () => void;
  request: unknown;
  analyticsPropertyFlow: string;
};

let lastSelectDeviceProps: MockSelectDeviceProps | undefined;
let lastDeviceActionModalProps: MockDeviceActionModalProps | undefined;

jest.mock("~/components/SelectDevice2", () => ({
  __esModule: true,
  default: (props: MockSelectDeviceProps) => {
    lastSelectDeviceProps = props;
    return null;
  },
}));

jest.mock("~/components/DeviceActionModal", () => ({
  __esModule: true,
  default: (props: MockDeviceActionModalProps) => {
    lastDeviceActionModalProps = props;
    return null;
  },
}));

const makeNavigation = () => ({
  pop: jest.fn(),
  setOptions: jest.fn(),
});

const mockDevice: Device = {
  deviceId: "dev-1",
  modelId: "nanoX",
  wired: false,
} as unknown as Device;

describe("DeviceConnect screen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    lastSelectDeviceProps = undefined;
    lastDeviceActionModalProps = undefined;
  });

  it("should use connectAppAction by default and forward AppResult once", () => {
    const navigation = makeNavigation();
    const onSuccess = jest.fn();
    const route = {
      key: "device-connect",
      name: ScreenName.DeviceConnect,
      params: {
        appName: "Ethereum",
        requireLatestFirmware: true,
        allowPartialDependencies: true,
        allowNonOnboardedDevice: true,
        skipAppInstallIfNotFound: true,
        onSuccess,
      },
    };

    render(<DeviceConnect navigation={navigation as never} route={route as never} />);

    expect(mockUseAppDeviceAction).toHaveBeenCalledWith({ allowNonOnboardedDevice: true });
    expect(lastDeviceActionModalProps?.action).toBe(mockConnectAppAction);
    expect(lastDeviceActionModalProps?.request).toEqual({
      appName: "Ethereum",
      requireLatestFirmware: true,
      allowPartialDependencies: true,
      skipAppInstallIfNotFound: true,
    });
    expect(lastSelectDeviceProps?.stopBleScanning).toBe(false);

    act(() => {
      lastSelectDeviceProps?.onSelect(mockDevice);
    });
    expect(lastDeviceActionModalProps?.device).toBe(mockDevice);
    expect(lastSelectDeviceProps?.stopBleScanning).toBe(true);

    const appResult = {
      device: mockDevice,
      appAndVersion: { name: "Ethereum", version: "1.10.0", flags: Buffer.from([0]) },
    } as unknown as AppResult;

    act(() => {
      lastDeviceActionModalProps?.onResult?.(appResult);
      lastDeviceActionModalProps?.onResult?.(appResult);
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith(appResult);
    expect(navigation.pop).toHaveBeenCalledTimes(1);
  });

  it("should use connectManagerAction when allowManager is true and map ManagerResult to AppResult", () => {
    const navigation = makeNavigation();
    const onSuccess = jest.fn();
    const route = {
      key: "device-connect",
      name: ScreenName.DeviceConnect,
      params: {
        allowManager: true,
        onSuccess,
      },
    };

    render(<DeviceConnect navigation={navigation as never} route={route as never} />);

    expect(lastDeviceActionModalProps?.action).toBe(mockConnectManagerAction);
    expect(lastDeviceActionModalProps?.request).toEqual({});

    const seFlags = Buffer.from([7]);
    const managerResult = {
      device: mockDevice,
      deviceInfo: { version: "2.2.3", seFlags } as unknown as DeviceInfo,
      result: null,
    } as unknown as ManagerResult;

    act(() => {
      lastDeviceActionModalProps?.onResult?.(managerResult);
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith({
      device: mockDevice,
      appAndVersion: {
        name: "BOLOS",
        version: "2.2.3",
        flags: seFlags,
      },
    });
    expect(navigation.pop).toHaveBeenCalledTimes(1);
  });

  it("should reset the selected device when DeviceActionModal closes", () => {
    const navigation = makeNavigation();
    const route = {
      key: "device-connect",
      name: ScreenName.DeviceConnect,
      params: {
        onSuccess: jest.fn(),
      },
    };

    render(<DeviceConnect navigation={navigation as never} route={route as never} />);

    act(() => {
      lastSelectDeviceProps?.onSelect(mockDevice);
    });
    expect(lastDeviceActionModalProps?.device).toBe(mockDevice);

    act(() => {
      lastDeviceActionModalProps?.onClose?.();
    });
    expect(lastDeviceActionModalProps?.device).toBeUndefined();
  });

  it("should update and reset header options via requestToSetHeaderOptions", () => {
    const navigation = makeNavigation();
    const route = {
      key: "device-connect",
      name: ScreenName.DeviceConnect,
      params: {
        onSuccess: jest.fn(),
      },
    };

    render(<DeviceConnect navigation={navigation as never} route={route as never} />);

    const headerLeft = jest.fn();
    const headerRight = jest.fn();

    act(() => {
      lastSelectDeviceProps?.requestToSetHeaderOptions({
        type: "set",
        options: { headerLeft, headerRight },
      });
    });

    expect(navigation.setOptions).toHaveBeenCalledWith({
      headerShown: true,
      headerLeft,
      headerRight,
    });

    act(() => {
      lastSelectDeviceProps?.requestToSetHeaderOptions({ type: "clean" });
    });

    expect(navigation.setOptions).toHaveBeenLastCalledWith(
      expect.objectContaining({
        headerShown: true,
      }),
    );

    const options = deviceConnectHeaderOptions(((k: string) => k) as never);
    expect(options.headerShown).toBe(true);
    expect(options.title).toBe("deviceConnect.title");
  });
});
