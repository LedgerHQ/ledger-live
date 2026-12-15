import React from "react";
import { act } from "@testing-library/react";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { removeDevice } from "~/renderer/actions/devices";
import Dashboard from "../Dashboard";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceInfo } from "@ledgerhq/types-live";
import { Device } from "@ledgerhq/live-common/hw/actions/types";

jest.mock("../DeviceDashboard", () => ({
  __esModule: true,
  default: () => <div data-testid="device-dashboard">DeviceDashboard</div>,
}));

jest.mock("../FirmwareUpdate", () => ({
  __esModule: true,
  default: () => <div data-testid="firmware-update">FirmwareUpdate</div>,
}));

jest.mock("LLD/features/OsUpdate/components/OsUpdateEntry", () => ({
  OsUpdateEntry: ({
    setPreventResetOnDeviceChange,
    setIsOsUpdateFlowOpen,
  }: {
    setPreventResetOnDeviceChange: (value: boolean) => void;
    setIsOsUpdateFlowOpen: (value: boolean) => void;
  }) => (
    <>
      <button
        onClick={() => {
          setPreventResetOnDeviceChange(true);
          setIsOsUpdateFlowOpen(true);
        }}
      >
        open flow
      </button>
      <button
        onClick={() => {
          setPreventResetOnDeviceChange(false);
          setIsOsUpdateFlowOpen(false);
        }}
      >
        close flow
      </button>
    </>
  ),
}));

describe("Dashboard", () => {
  const dashboardProps = {
    device: {
      deviceId: "test-device",
      modelId: DeviceModelId.nanoX,
    } as Device,
    deviceInfo: {
      version: "1.0.0",
      isOSU: false,
      mcuVersion: "1.0",
      languageId: 0,
    } as DeviceInfo & { languageId: number },
    onRefreshDeviceInfo: jest.fn(),
    onReset: jest.fn(),
    appsToRestore: [],
    result: null,
  };

  it("renders FirmwareUpdate when result is null", () => {
    render(<Dashboard {...dashboardProps} />);
    expect(screen.getByTestId("firmware-update")).toBeInTheDocument();
    expect(screen.queryByTestId("device-dashboard")).toBeNull();
  });

  it("renders DeviceDashboard when result is provided", () => {
    const result = {
      appByName: {},
      appsListNames: [],
      installedAvailable: true,
      installed: [],
      installedLanguagePack: undefined,
      deviceInfo: dashboardProps.deviceInfo,
      deviceModelId: DeviceModelId.nanoX,
      deviceName: "Nano X",
      firmware: null,
      customImageBlocks: 0,
    };
    render(<Dashboard {...dashboardProps} result={result} />);
    expect(screen.getByTestId("device-dashboard")).toBeInTheDocument();
    expect(screen.queryByTestId("firmware-update")).toBeNull();
  });

  describe("with the new OS update flow", () => {
    const device = { deviceId: "test-device", modelId: DeviceModelId.nanoX, wired: true } as Device;

    const setup = () => {
      const onReset = jest.fn();
      const utils = render(<Dashboard {...dashboardProps} onReset={onReset} />, {
        initialState: {
          devices: { currentDevice: device, devices: [device] },
          ...withFlagOverrides({ ldmkOsUpdates: { enabled: true } }),
        },
      });
      return { ...utils, onReset };
    };

    it("does not reset when the device disconnects while the flow is open", async () => {
      const { user, store, onReset } = setup();

      await user.click(screen.getByText("open flow"));
      act(() => {
        store.dispatch(removeDevice(device));
      });

      expect(onReset).not.toHaveBeenCalled();
    });

    it("resets once the flow is closed after a disconnection", async () => {
      const { user, store, onReset } = setup();

      await user.click(screen.getByText("open flow"));
      act(() => {
        store.dispatch(removeDevice(device));
      });
      await user.click(screen.getByText("close flow"));

      expect(onReset).toHaveBeenCalledTimes(1);
    });
  });
});
