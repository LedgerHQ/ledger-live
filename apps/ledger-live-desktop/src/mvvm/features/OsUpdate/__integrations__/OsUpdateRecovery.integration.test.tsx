import React from "react";
import { BehaviorSubject, NEVER } from "rxjs";
import { DeviceModelId as DmkDeviceModelId, DeviceStatus } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { track, trackPage } from "@shared/analytics";
import { render, screen, waitFor } from "tests/testSetup";
import { BootloaderRecoveryEntry } from "../components/BootloaderRecoveryEntry";
import {
  OsUpdateRecovery,
  OsUpdateRecoveryProvider,
  type OsUpdateRecoveryMode,
} from "../components/OsUpdateRecovery";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(() => Promise.resolve()),
  trackPage: jest.fn(),
}));

const connectedDevice = {
  id: "device-1",
  sessionId: "session-1",
  modelId: DmkDeviceModelId.STAX,
  name: "Lily's Stax",
  type: "USB",
  transport: "USB",
};

const mockDmk = {
  listConnectedDevices: () => [connectedDevice],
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

const device: Device = { deviceId: "device-1", modelId: DeviceModelId.stax, wired: false };

describe("BootloaderRecoveryEntry", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("tells the user the device is in bootloader mode", () => {
    render(<BootloaderRecoveryEntry device={device} />);

    expect(screen.getByText("Device in Bootloader mode.")).toBeVisible();
  });

  it("tracks the bootloader page on the Desktop platform over USB", () => {
    render(<BootloaderRecoveryEntry device={device} />);

    expect(trackPage).toHaveBeenCalledWith({
      category: "OS Update - Bootloader Detected",
      props: expect.objectContaining({ platform: "lwd", transport: "usb" }),
    });
  });

  it("leaves the device alone until the user continues", () => {
    render(<BootloaderRecoveryEntry device={device} />);

    expect(track).not.toHaveBeenCalledWith("osupdate_started", expect.anything());
  });

  it("asks the manager to repair the device when the user continues", async () => {
    const startRecovery = jest.fn();
    const { user } = render(
      <OsUpdateRecoveryProvider value={startRecovery}>
        <BootloaderRecoveryEntry device={device} />
      </OsUpdateRecoveryProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(startRecovery).toHaveBeenCalledWith({
      device,
      mode: OsUpdateFlowMode.BOOTLOADER_REPAIR,
    });
  });
});

describe("OsUpdateRecovery", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each<[string, OsUpdateRecoveryMode, string]>([
    ["a bootloader repair", OsUpdateFlowMode.BOOTLOADER_REPAIR, "bootloaderRepair"],
    ["an OSU resume", OsUpdateFlowMode.OSU_RESUME, "osuResume"],
  ])("starts the flow right away for %s", async (_label, mode, trackedMode) => {
    render(<OsUpdateRecovery device={device} mode={mode} onDone={jest.fn()} />);

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith(
        "osupdate_started",
        expect.objectContaining({ platform: "lwd", transport: "usb", mode: trackedMode }),
      ),
    );
  });
});
