import React from "react";
import { BehaviorSubject, NEVER } from "rxjs";
import { DeviceModelId, DeviceStatus } from "@ledgerhq/device-management-kit";
import { Route, Routes } from "react-router";
import { render, screen, waitFor } from "tests/testSetup";
import OsUpdatesDebugHub from "../Debug/OsUpdatesDebugHub";
import OsUpdateGallery from "../Debug/Gallery";
import OsUpdatesOrchestratorDebug from "../Debug/Orchestrator";
import { OS_UPDATES_DEBUG_ROUTES } from "../Debug/debugRoutes";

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

function renderDebugRoutes() {
  return render(
    <Routes>
      <Route path={OS_UPDATES_DEBUG_ROUTES.hub} element={<OsUpdatesDebugHub />} />
      <Route path={OS_UPDATES_DEBUG_ROUTES.gallery} element={<OsUpdateGallery />} />
      <Route path={OS_UPDATES_DEBUG_ROUTES.orchestrator} element={<OsUpdatesOrchestratorDebug />} />
    </Routes>,
    { initialRoute: OS_UPDATES_DEBUG_ROUTES.hub },
  );
}

describe("OS updates debug section", () => {
  beforeEach(() => {
    mockConnectedDevices = [];
    mockDmk.sendCommand.mockClear();
    window.localStorage.clear();
  });

  it("should open the screen gallery from the hub and come back", async () => {
    const { user } = renderDebugRoutes();

    await user.click(screen.getByRole("button", { name: "Open the gallery" }));
    expect(screen.getByTestId("os-update-gallery")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByTestId("os-updates-debug-hub")).toBeVisible();
  });

  it("should preview an orchestrator state as a modal from the gallery", async () => {
    const { user } = renderDebugRoutes();
    await user.click(screen.getByRole("button", { name: "Open the gallery" }));

    await user.click(screen.getAllByRole("button", { name: "Unexpected error" })[0]);

    expect(screen.getByTestId("os-update-unexpected-error")).toBeVisible();
  });

  it("should not start the live flow without a connected device", async () => {
    const { user } = renderDebugRoutes();

    await user.click(screen.getByRole("button", { name: "Open the live flow" }));

    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
  });

  it("should not start the live flow on a device other than the selected one", async () => {
    mockConnectedDevices = [connectedDevice];
    const { user } = renderDebugRoutes();
    await user.click(screen.getByRole("button", { name: "Open the live flow" }));
    mockConnectedDevices = [{ ...connectedDevice, id: "device-2", sessionId: "session-2" }];

    await user.click(screen.getByRole("button", { name: "Start" }));

    expect(mockDmk.sendCommand).not.toHaveBeenCalled();
  });

  it("should seed and remove the dummy backup of the connected device", async () => {
    mockConnectedDevices = [connectedDevice];
    const { user } = renderDebugRoutes();
    await user.click(screen.getByRole("button", { name: "Open the live flow" }));

    await user.click(screen.getByRole("button", { name: "Seed expired backup" }));
    await waitFor(() => expect(screen.getByText("25h old")).toBeVisible());

    await user.click(screen.getByRole("button", { name: "Remove backup" }));
    await waitFor(() => expect(screen.getByText("absent")).toBeVisible());
  });
});
