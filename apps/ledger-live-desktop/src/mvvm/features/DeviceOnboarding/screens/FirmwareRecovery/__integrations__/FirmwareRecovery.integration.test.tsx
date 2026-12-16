import React from "react";
import { BehaviorSubject, NEVER } from "rxjs";
import { DeviceModelId as DmkDeviceModelId, DeviceStatus } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { track } from "@shared/analytics";
import { render, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import FirmwareRecovery from "../index";

const mockNavigate = jest.fn();
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(() => Promise.resolve()),
  trackPage: jest.fn(),
}));

jest.mock("~/renderer/hooks/useBuyDeviceIntercept", () => ({
  useBuyDeviceIntercept: () => true,
}));

const device = { deviceId: "device-1", modelId: DeviceModelId.stax, wired: false };

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  useConnectManagerAction: () => ({
    useHook: () => ({
      device,
      deviceInfo: { isBootloader: true, isOSU: false },
      onAutoRepair: jest.fn(),
      onRetry: jest.fn(),
    }),
    mapResult: jest.fn(),
  }),
}));

const mockDmk = {
  listConnectedDevices: () => [
    {
      id: "device-1",
      sessionId: "session-1",
      modelId: DmkDeviceModelId.STAX,
      name: "Stax",
      type: "USB",
      transport: "USB",
    },
  ],
  listenToConnectedDevice: () => NEVER,
  getDeviceSessionState: () => new BehaviorSubject({ deviceStatus: DeviceStatus.CONNECTED }),
  listenToAvailableDevices: () => NEVER,
  sendCommand: jest.fn(),
  disconnect: jest.fn(() => Promise.resolve()),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => mockDmk,
}));

describe("FirmwareRecovery with a device in bootloader mode", () => {
  beforeEach(() => jest.clearAllMocks());

  it("starts the OS update repair when the user continues, with ldmkOsUpdates on", async () => {
    const { user } = render(<FirmwareRecovery />, {
      initialState: withFlagOverrides({ ldmkOsUpdates: { enabled: true } }),
    });

    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith(
        "osupdate_started",
        expect.objectContaining({ mode: "bootloaderRepair" }),
      ),
    );
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
