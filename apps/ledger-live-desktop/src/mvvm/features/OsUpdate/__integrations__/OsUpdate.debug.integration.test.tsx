import React from "react";
import { BehaviorSubject, NEVER } from "rxjs";
import { DeviceModelId, DeviceStatus } from "@ledgerhq/device-management-kit";
import { render, screen, waitFor } from "tests/testSetup";
import OsUpdatesDebugPage from "../Debug/OsUpdatesDebugPage";

const connectedDevice = {
  id: "device-1",
  sessionId: "session-1",
  modelId: DeviceModelId.STAX,
  name: "Lily's Stax",
  type: "USB",
  transport: "USB",
};

let mockConnectedDevices: (typeof connectedDevice)[] = [];

const mockDmk = {
  listConnectedDevices: () => mockConnectedDevices,
  listenToConnectedDevice: () => NEVER,
  getDeviceSessionState: () => new BehaviorSubject({ deviceStatus: DeviceStatus.CONNECTED }),
  listenToAvailableDevices: () => NEVER,
  sendCommand: jest.fn(),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => mockDmk,
}));

function renderDebugPage() {
  return render(<OsUpdatesDebugPage />);
}

describe("OS updates debug section", () => {
  beforeEach(() => {
    mockConnectedDevices = [];
    mockDmk.sendCommand.mockClear();
    window.localStorage.clear();
  });

  it("should switch between the screen gallery and the live flow", async () => {
    const { user } = renderDebugPage();
    expect(screen.getByTestId("os-update-gallery")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Live flow" }));
    expect(screen.getByTestId("os-updates-orchestrator-debug")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Screen gallery" }));
    expect(screen.getByTestId("os-update-gallery")).toBeVisible();
  });

  it("should preview an orchestrator state as a modal from the gallery", async () => {
    const { user } = renderDebugPage();

    await user.click(screen.getAllByRole("button", { name: "Unexpected error" })[0]);

    expect(screen.getByTestId("os-update-unexpected-error")).toBeVisible();
  });

  it("should not start the live flow without a connected device", async () => {
    const { user } = renderDebugPage();

    await user.click(screen.getByRole("button", { name: "Live flow" }));

    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
  });

  it("should not start the live flow on a device other than the selected one", async () => {
    mockConnectedDevices = [connectedDevice];
    const { user } = renderDebugPage();
    await user.click(screen.getByRole("button", { name: "Live flow" }));
    mockConnectedDevices = [{ ...connectedDevice, id: "device-2", sessionId: "session-2" }];

    await user.click(screen.getByRole("button", { name: "Start" }));

    expect(mockDmk.sendCommand).not.toHaveBeenCalled();
  });

  it("should seed and remove the dummy backup of the connected device", async () => {
    mockConnectedDevices = [connectedDevice];
    const { user } = renderDebugPage();
    await user.click(screen.getByRole("button", { name: "Live flow" }));

    await user.click(screen.getByRole("button", { name: "Seed expired backup" }));
    await waitFor(() => expect(screen.getByText("25h old")).toBeVisible());

    await user.click(screen.getByRole("button", { name: "Remove backup" }));
    await waitFor(() => expect(screen.getByText("absent")).toBeVisible());
  });
});
