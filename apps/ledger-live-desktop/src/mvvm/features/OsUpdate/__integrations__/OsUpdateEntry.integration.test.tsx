// oxlint-disable typescript/consistent-type-assertions
import React from "react";
import { useLocation } from "react-router";
import { BehaviorSubject, NEVER } from "rxjs";
import { DeviceModelId as DmkDeviceModelId, DeviceStatus } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo } from "@ledgerhq/types-live";
import type { OsUpdate } from "@domain/entity-device-os-update";
import { act } from "@testing-library/react";
import { render, screen, within } from "tests/testSetup";
import { removeDevice } from "~/renderer/actions/devices";
import { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { OsUpdateEntry } from "../components/OsUpdateEntry";
import { OsUpdateRecoveryProvider } from "../components/OsUpdateRecovery";

const connectedDevice = {
  id: "device-1",
  sessionId: "session-1",
  modelId: DmkDeviceModelId.STAX,
  name: "Stax",
  type: "USB",
  transport: "USB",
};

const mockDmk = {
  listConnectedDevices: () => [connectedDevice],
  listenToConnectedDevice: () => NEVER,
  getDeviceSessionState: () => new BehaviorSubject({ deviceStatus: DeviceStatus.CONNECTED }),
  listenToAvailableDevices: () => NEVER,
  sendCommand: jest.fn(),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => mockDmk,
}));

const deviceInfo = { version: "1.8.0" } as DeviceInfo;

const device: Device = {
  deviceId: "device-1",
  deviceName: "Stax",
  modelId: DeviceModelId.stax,
  wired: true,
};

const osUpdate = {
  finalFirmware: { name: "1.8.0-il3", version: "1.8.0" },
  osuFirmware: { notes: "notes" },
} as OsUpdate;

function Search() {
  return <span data-testid="search">{useLocation().search}</span>;
}

function setup({
  osUpdates = [osUpdate],
  openOnMount = false,
  disabled = false,
  entryDevice = device,
  entryDeviceInfo = deviceInfo,
  hasBackup = false,
} = {}) {
  const setPreventResetOnDeviceChange = jest.fn();
  const setIsOsUpdateFlowOpen = jest.fn();
  const onReset = jest.fn();
  const startRecovery = jest.fn();
  const utils = render(
    <OsUpdateRecoveryProvider value={startRecovery}>
      <Search />
      <OsUpdateEntry
        device={entryDevice}
        deviceInfo={entryDeviceInfo}
        disabled={disabled}
        openOnMount={openOnMount}
        setPreventResetOnDeviceChange={setPreventResetOnDeviceChange}
        setIsOsUpdateFlowOpen={setIsOsUpdateFlowOpen}
        onReset={onReset}
      />
    </OsUpdateRecoveryProvider>,
    {
      initialRoute: openOnMount ? "/manager?firmwareUpdate=true" : "/manager",
      initialState: {
        deviceOsUpdate: { osUpdates, hasBackup },
        devices: { currentDevice: device, devices: [device] },
        settings: { hasCompletedOnboarding: true },
      },
    },
  );
  return { ...utils, setPreventResetOnDeviceChange, setIsOsUpdateFlowOpen, onReset, startRecovery };
}

describe("OsUpdateEntry", () => {
  it("asks My Ledger to resume the update of a device in OSU mode", () => {
    const { startRecovery } = setup({ entryDeviceInfo: { ...deviceInfo, isOSU: true } });

    expect(startRecovery).toHaveBeenCalledWith({ device, mode: OsUpdateFlowMode.OSU_RESUME });
  });

  it("leaves a device not in OSU mode to the banner", () => {
    const { startRecovery } = setup();

    expect(startRecovery).not.toHaveBeenCalled();
  });

  it("shows nothing when the device has no OS update", () => {
    setup({ osUpdates: [] });

    expect(screen.queryByTestId("fw-update-banner")).toBeNull();
  });

  describe("when the firmware of the device is too old to be updated", () => {
    const nanoS: Device = { ...device, modelId: DeviceModelId.nanoS };
    const old = { entryDevice: nanoS, entryDeviceInfo: { version: "1.2.0" } as DeviceInfo };

    it("shows the device too old card instead of the update banner", () => {
      setup(old);

      expect(screen.getByTestId("os-update-device-too-old")).toBeVisible();
      expect(screen.queryByTestId("fw-update-banner")).toBeNull();
    });

    it("does not show the card for a device that can be updated", () => {
      setup();

      expect(screen.queryByTestId("os-update-device-too-old")).toBeNull();
    });
  });

  describe("uninstall apps hint", () => {
    const nanoS: Device = { ...device, modelId: DeviceModelId.nanoS };
    const withVersion = (version: string) => ({
      entryDevice: nanoS,
      entryDeviceInfo: { version } as DeviceInfo,
    });

    it.each(["1.4.2", "1.3.0"])("is shown on a Nano S %s", version => {
      setup(withVersion(version));

      expect(screen.getByTestId("os-update-remove-apps-hint")).toBeVisible();
    });

    it.each([
      ["a Nano S above 1.4.2", withVersion("1.6.0")],
      ["another model", {}],
    ])("is not shown on %s", (_, props) => {
      setup(props);

      expect(screen.queryByTestId("os-update-remove-apps-hint")).toBeNull();
    });
  });

  it("opens What's new with the last OS update from the banner", async () => {
    const { user, setPreventResetOnDeviceChange, setIsOsUpdateFlowOpen } = setup();
    expect(screen.queryByTestId("os-update-whats-new-screen")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Update" }));

    const whatsNew = screen.getByTestId("os-update-whats-new-screen");
    expect(whatsNew).toBeVisible();
    expect(within(whatsNew).getByText("Version 1.8.0-il3")).toBeVisible();
    expect(setPreventResetOnDeviceChange).toHaveBeenCalledWith(true);
    expect(setIsOsUpdateFlowOpen).toHaveBeenCalledWith(true);
  });

  it("keeps the banner while the device reboots", () => {
    const { store } = setup();

    act(() => {
      store.dispatch(removeDevice(device));
    });

    expect(screen.getByTestId("fw-update-banner")).toBeVisible();
  });

  it("disables the banner while apps are being installed", () => {
    setup({ disabled: true });

    expect(screen.getByRole("button", { name: "Update" })).toBeDisabled();
  });

  it("opens What's new by itself when My Ledger is opened for the update", () => {
    setup({ openOnMount: true });

    expect(screen.getByTestId("os-update-whats-new-screen")).toBeVisible();
  });

  it("consumes the url param so a later reconnection does not reopen What's new", () => {
    setup({ openOnMount: true });

    expect(screen.getByTestId("search")).toHaveTextContent("");
  });

  it("does not open What's new by itself without an OS update", () => {
    setup({ osUpdates: [], openOnMount: true });

    expect(screen.queryByTestId("os-update-whats-new-screen")).toBeNull();
  });

  it("closes What's new and lets My Ledger reset on device changes again", async () => {
    const { user, setPreventResetOnDeviceChange, setIsOsUpdateFlowOpen } = setup({
      openOnMount: true,
    });

    await user.keyboard("{Escape}");

    expect(screen.queryByTestId("os-update-whats-new-screen")).toBeNull();
    expect(setPreventResetOnDeviceChange).toHaveBeenLastCalledWith(false);
    expect(setIsOsUpdateFlowOpen).toHaveBeenLastCalledWith(false);
  });

  describe("backup banner", () => {
    it("is hidden without a backup", () => {
      setup();

      expect(screen.queryByTestId("backup-banner")).toBeNull();
    });

    it("shows under the OS update banner when there is a backup", () => {
      setup({ hasBackup: true });

      const banner = screen.getByTestId("fw-update-banner");
      const backup = screen.getByTestId("backup-banner");
      expect(
        banner.compareDocumentPosition(backup) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("shows without an OS update", () => {
      setup({ hasBackup: true, osUpdates: [] });

      expect(screen.getByTestId("backup-banner")).toBeVisible();
      expect(screen.queryByTestId("fw-update-banner")).toBeNull();
    });

    it("closes the confirmation with Escape without opening the flow", async () => {
      const { user, setPreventResetOnDeviceChange } = setup({ hasBackup: true });

      await user.click(screen.getByTestId("backup-banner-restore"));
      await user.keyboard("{Escape}");

      expect(screen.queryByTestId("backup-restore-confirmation")).toBeNull();
      expect(setPreventResetOnDeviceChange).not.toHaveBeenCalled();
    });

    it("opens the restore flow once the confirmation is accepted", async () => {
      const { user, setPreventResetOnDeviceChange } = setup({ hasBackup: true });

      await user.click(screen.getByTestId("backup-banner-restore"));
      expect(screen.getByTestId("backup-restore-confirmation")).toBeVisible();
      await user.click(screen.getByTestId("backup-restore-confirmation-confirm"));

      expect(setPreventResetOnDeviceChange).toHaveBeenCalledWith(true);
      expect(screen.queryByTestId("os-update-whats-new-screen")).toBeNull();
    });
  });
});
