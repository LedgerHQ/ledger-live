import React from "react";
import { act, render, withFlagOverrides } from "tests/testSetup";
import { DeviceModelId } from "@ledgerhq/devices";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useGenuineCheck, type GenuineState } from "@ledgerhq/live-common/hw/hooks/useGenuineCheck";
import { useGetLatestAvailableFirmware } from "@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware";
import { setDrawer } from "~/renderer/drawers/Provider";
import OnboardingOsUpdate from "LLD/features/OsUpdate/screens/OnboardingOsUpdate";
import EarlySecurityChecks from ".";
import Body from "./Body";
import { Status as SoftwareCheckStatus } from "../types";

jest.mock("react-i18next", () => ({
  ...jest.requireActual("react-i18next"),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => ({ listConnectedDevices: jest.fn() }),
}));

jest.mock("LLD/features/OsUpdate/hooks/useResolveOsUpdates", () => ({
  useResolveOsUpdates: () => false,
}));

jest.mock("~/renderer/drawers/Provider", () => ({
  __esModule: true,
  ...jest.requireActual("~/renderer/drawers/Provider"),
  setDrawer: jest.fn(),
}));

jest.mock("@shared/network-status", () => ({
  ...jest.requireActual("@shared/network-status"),
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}));

jest.mock("~/renderer/hooks/useTheme", () => ({
  __esModule: true,
  default: () => ({ theme: "light" }),
}));

jest.mock("~/renderer/hooks/useLocalizedUrls", () => ({
  useLocalizedUrl: () => "https://example.test",
}));

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  useConnectManagerAction: () => ({
    useHook: () => ({
      result: undefined,
      isLoading: false,
      error: undefined,
      allowManagerRequested: false,
      allowManagerGranted: false,
    }),
  }),
}));

jest.mock("@ledgerhq/live-common/hw/hooks/useGenuineCheck", () => ({
  useGenuineCheck: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware", () => ({
  useGetLatestAvailableFirmware: jest.fn(),
}));

jest.mock("./Body", () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

const mockedUseGenuineCheck = jest.mocked(useGenuineCheck);
const mockedUseGetLatestAvailableFirmware = jest.mocked(useGetLatestAvailableFirmware);
const mockedBody = jest.mocked(Body);

const deviceA: Device = {
  deviceId: "device-a",
  deviceName: "Device A",
  modelId: DeviceModelId.nanoX,
  wired: true,
};

const deviceB: Device = {
  deviceId: "device-b",
  deviceName: "Device B",
  modelId: DeviceModelId.nanoX,
  wired: true,
};

const noAvailableFirmwareState = {
  firmwareUpdateContext: null,
  deviceInfo: null,
  status: "no-available-firmware" as const,
  lockedDevice: false,
  error: null,
};

const baseProps = {
  onComplete: jest.fn(),
  onGenuineCheckPassed: jest.fn(),
  restartChecksAfterUpdate: jest.fn(),
  isInitialRunOfSecurityChecks: true,
  fwUpdateInterrupted: null,
  setFwUpdateInterrupted: jest.fn(),
  isDeviceConnected: true,
  onFirmwareUpdateClose: jest.fn(),
  onOsUpdateRunningChange: jest.fn(),
};

/** Mimics the real useGenuineCheck hook: genuineState is sticky across
 * `isHookEnabled` toggles and only clears when resetGenuineCheckState is called. */
function mockGenuineCheck(initialGenuineState: GenuineState) {
  let genuineState = initialGenuineState;
  const resetGenuineCheckState = jest.fn(() => {
    genuineState = "unchecked";
  });
  mockedUseGenuineCheck.mockImplementation(() => ({
    genuineState,
    devicePermissionState: "unrequested",
    error: null,
    resetGenuineCheckState,
  }));
  return { resetGenuineCheckState };
}

function lastBodyProps() {
  const calls = mockedBody.mock.calls;
  return calls[calls.length - 1][0];
}

describe("EarlySecurityChecks", () => {
  beforeEach(() => {
    mockedUseGetLatestAvailableFirmware.mockReturnValue({ state: noAvailableFirmwareState });
  });

  it("resets the genuine and firmware check status when the device identity changes mid-flow", () => {
    const { resetGenuineCheckState } = mockGenuineCheck("genuine");

    const { rerender } = render(<EarlySecurityChecks device={deviceA} {...baseProps} />);

    expect(lastBodyProps().genuineCheckStatus).toBe(SoftwareCheckStatus.completed);

    rerender(<EarlySecurityChecks device={deviceB} {...baseProps} />);

    expect(resetGenuineCheckState).toHaveBeenCalled();
    expect(lastBodyProps().genuineCheckStatus).toBe(SoftwareCheckStatus.inactive);
    expect(lastBodyProps().firmwareUpdateStatus).toBe(SoftwareCheckStatus.inactive);
  });

  it("does not reset when re-rendered with the same device identity", () => {
    const { resetGenuineCheckState } = mockGenuineCheck("genuine");

    const { rerender } = render(<EarlySecurityChecks device={deviceA} {...baseProps} />);
    expect(lastBodyProps().genuineCheckStatus).toBe(SoftwareCheckStatus.completed);

    rerender(<EarlySecurityChecks device={{ ...deviceA }} {...baseProps} />);

    expect(resetGenuineCheckState).not.toHaveBeenCalled();
    expect(lastBodyProps().genuineCheckStatus).toBe(SoftwareCheckStatus.completed);
  });

  it("reports the device that passed the genuine check", () => {
    mockGenuineCheck("genuine");

    render(<EarlySecurityChecks device={deviceA} {...baseProps} />);

    expect(baseProps.onGenuineCheckPassed).toHaveBeenCalledWith("device-a");
  });

  describe("with the OS updates flow", () => {
    const availableFirmwareState = {
      firmwareUpdateContext: { final: { id: 1, name: "2.4.0" } },
      deviceInfo: { version: "2.3.0", isOSU: false },
      status: "available-firmware" as const,
      lockedDevice: false,
      error: null,
    };

    function renderWithUpdates(enabled: boolean) {
      mockGenuineCheck("genuine");
      mockedUseGetLatestAvailableFirmware.mockReturnValue({
        state: availableFirmwareState,
      } as unknown as ReturnType<typeof useGetLatestAvailableFirmware>);
      render(<EarlySecurityChecks device={deviceA} {...baseProps} />, {
        initialState: {
          ...withFlagOverrides({ ldmkOsUpdates: { enabled } }),
          deviceOsUpdate: { osUpdates: [{ version: "2.4.0" }], hasBackup: false },
        } as never,
      });
    }

    it("opens the new flow in the drawer when the flag is on and updates are resolved", () => {
      renderWithUpdates(true);

      act(() => lastBodyProps().onClickViewUpdate());

      expect(setDrawer).toHaveBeenCalledWith(
        OnboardingOsUpdate,
        expect.objectContaining({ device: deviceA }),
        expect.anything(),
      );
      expect(baseProps.onOsUpdateRunningChange).toHaveBeenCalledWith(true);
    });

    function openOsUpdateDrawerProps() {
      renderWithUpdates(true);
      act(() => lastBodyProps().onClickViewUpdate());
      return jest
        .mocked(setDrawer)
        .mock.calls.find(([component]) => component === OnboardingOsUpdate)?.[1];
    }

    it.each([true, false])(
      "closes the flow and restarts the checks when it leaves (completed: %s)",
      completed => {
        const drawerProps = openOsUpdateDrawerProps();

        act(() => drawerProps?.onLeave(completed));

        expect(baseProps.onOsUpdateRunningChange).toHaveBeenLastCalledWith(false, completed);
        expect(setDrawer).toHaveBeenLastCalledWith();
        expect(baseProps.setFwUpdateInterrupted).toHaveBeenCalledWith(
          availableFirmwareState.firmwareUpdateContext.final,
        );
        expect(baseProps.restartChecksAfterUpdate).toHaveBeenCalled();
      },
    );

    it("releases the running flag when the drawer is dismissed without leaving", () => {
      renderWithUpdates(true);
      act(() => lastBodyProps().onClickViewUpdate());
      const drawerProps = jest
        .mocked(setDrawer)
        .mock.calls.find(([component]) => component === OnboardingOsUpdate)?.[1];

      act(() => drawerProps?.onDismiss());

      expect(baseProps.onOsUpdateRunningChange).toHaveBeenLastCalledWith(false);
    });

    it("does not open the new flow when the flag is off", () => {
      renderWithUpdates(false);

      act(() => lastBodyProps().onClickViewUpdate());

      expect(setDrawer).not.toHaveBeenCalledWith(
        OnboardingOsUpdate,
        expect.anything(),
        expect.anything(),
      );
    });
  });
});
