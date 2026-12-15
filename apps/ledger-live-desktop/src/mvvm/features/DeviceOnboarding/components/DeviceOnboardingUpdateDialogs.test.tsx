import React from "react";
import { render, screen } from "tests/testSetup";
import type { FirmwareUpdateWithAppsRestore } from "../hooks/useFirmwareUpdateWithAppsRestore";
import { DeviceOnboardingUpdateDialogs } from "./DeviceOnboardingUpdateDialogs";

function updateFlow(
  overrides: Partial<FirmwareUpdateWithAppsRestore> = {},
): FirmwareUpdateWithAppsRestore {
  return {
    phase: "listing",
    isAllowManagerOpen: true,
    isLocked: false,
    retry: jest.fn(),
    cancel: jest.fn(),
    apps: [],
    listingError: null,
    restoreError: null,
    openFirmwareUpdate: jest.fn(),
    reset: jest.fn(),
    ...overrides,
  };
}

function renderDialogs(flow: FirmwareUpdateWithAppsRestore) {
  return render(<DeviceOnboardingUpdateDialogs sessionDevice={null} updateFlow={flow} />);
}

describe("DeviceOnboardingUpdateDialogs", () => {
  it("asks the user to allow the manager on an unlocked device", () => {
    renderDialogs(updateFlow());

    expect(screen.getByTestId("allow-manager-dialog")).toBeVisible();
  });

  it("shows the locked retry instead of the manager prompt when the device is locked", () => {
    renderDialogs(updateFlow({ isLocked: true }));

    expect(screen.queryByTestId("allow-manager-dialog")).toBeNull();
    expect(screen.getByTestId("apps-restore-dialog")).toBeVisible();
  });

  it("shows the listing error instead of the manager prompt when the listing fails", () => {
    renderDialogs(updateFlow({ listingError: new Error("Unable to list the apps") }));

    expect(screen.queryByTestId("allow-manager-dialog")).toBeNull();
    expect(screen.getByTestId("apps-restore-dialog")).toBeVisible();
  });
});
