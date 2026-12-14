import React from "react";
import { fireEvent, render, screen, within } from "tests/testSetup";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import type { DeviceOnboardingSessionDevice } from "@features/platform-device-onboarding";
import type { DeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import type { FirmwareUpdateWithAppsRestore } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateWithAppsRestore";
import { DeviceOnboardingFunnel } from "./DeviceOnboardingFunnel";

function updateFlow(
  overrides: Partial<FirmwareUpdateWithAppsRestore> = {},
): FirmwareUpdateWithAppsRestore {
  return {
    phase: "idle",
    isAllowManagerOpen: false,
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

const nanoSession: DeviceOnboardingSessionDevice = {
  name: "My Nano",
  modelId: "nanoX",
  sessionId: "session-1",
  wired: true,
};

function funnelElement(
  flow: FirmwareUpdateWithAppsRestore,
  sessionDevice: DeviceOnboardingSessionDevice | null,
  error: string | null = null,
) {
  const host: DeviceOnboardingRunHost = {
    machineState: null,
    context: null,
    sessionDevice,
    send: jest.fn(() => true),
    updateFlow: flow,
    closeFirmwareHandover: jest.fn(),
  };
  const funnel: DeviceOnboardingQaFunnelProps = {
    wasReadOnlyAtEntry: false,
    applyExits: false,
    status: "connecting",
    error,
    canContinue: false,
    run: {
      state: null,
      context: null,
      snapshot: null,
      liveDevice: null,
      status: "connecting",
      error,
      send: jest.fn(() => true),
      connect: jest.fn(),
      abortFirmwareReconnect: jest.fn(),
    },
    onContinue: jest.fn(),
    onRetry: jest.fn(),
    onClose: jest.fn(),
  };
  return <DeviceOnboardingFunnel funnel={funnel} host={host} />;
}

function renderFunnel(
  flow: FirmwareUpdateWithAppsRestore,
  sessionDevice: DeviceOnboardingSessionDevice | null = null,
  error: string | null = null,
) {
  return render(funnelElement(flow, sessionDevice, error));
}

describe("DeviceOnboardingFunnel", () => {
  it("shows the reconnect error and the retry instead of the checks while the device is not back", () => {
    renderFunnel(updateFlow(), nanoSession, "Unable to reconnect to the device");

    expect(screen.getByTestId("device-onboarding-qa-error")).toHaveTextContent(
      "Unable to reconnect to the device",
    );
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  it("shows neither the allow manager nor the apps restore while the OS update is not running", () => {
    renderFunnel(updateFlow());

    expect(screen.queryByTestId("allow-manager-dialog")).toBeNull();
    expect(screen.queryByTestId("apps-restore-dialog")).toBeNull();
  });

  it("asks the user to allow the manager while the apps are listed", () => {
    renderFunnel(updateFlow({ phase: "listing", isAllowManagerOpen: true }));

    expect(screen.getByTestId("allow-manager-dialog")).toBeVisible();
    expect(screen.queryByTestId("apps-restore-dialog")).toBeNull();
  });

  it("lists the apps as the update reinstalls them, with the skipped ones noted", () => {
    renderFunnel(
      updateFlow({
        phase: "restoring",
        apps: [
          { name: "Bitcoin", state: "installing" },
          { name: "Dogecoin", state: "skipped" },
        ],
      }),
    );

    const list = within(screen.getByTestId("apps-restore-list"));
    expect(list.getAllByRole("listitem").map(item => item.getAttribute("data-state"))).toEqual([
      "installing",
      "skipped",
    ]);
    expect(list.getByText("Bitcoin app")).toBeVisible();
  });

  it("hides the apps restore while the allow manager asks for the device during a reconnect", () => {
    renderFunnel(updateFlow({ phase: "reconnecting", isAllowManagerOpen: true }));

    expect(screen.getByTestId("allow-manager-dialog")).toBeVisible();
    expect(screen.queryByTestId("apps-restore-dialog")).toBeNull();
  });

  it("asks the user to unlock the device while it is locked, and restarts the install from there", () => {
    const flow = updateFlow({ phase: "listing", isLocked: true });
    renderFunnel(flow);

    fireEvent.click(screen.getByRole("button", { name: "Restart installation" }));

    expect(screen.getByTestId("apps-restore-dialog")).toBeVisible();
    expect(flow.retry).toHaveBeenCalledTimes(1);
  });

  it("keeps naming the device while it reboots and leaves the session", () => {
    const flow = updateFlow({ phase: "listing", isAllowManagerOpen: true });
    const { rerender } = renderFunnel(flow, nanoSession);
    expect(screen.getByText("My Nano")).toBeVisible();

    rerender(funnelElement(flow, null));

    expect(screen.getByText("My Nano")).toBeVisible();
  });

  it("lets the user leave a locked listing without restarting the installation", () => {
    const flow = updateFlow({ phase: "listing", isLocked: true });
    renderFunnel(flow);

    fireEvent.click(screen.getByRole("button", { name: "I'll do this later" }));

    expect(flow.cancel).toHaveBeenCalledTimes(1);
    expect(flow.retry).not.toHaveBeenCalled();
  });

  it("offers to retry a failed listing, and to leave it without reinstalling the apps", () => {
    const flow = updateFlow({ phase: "listing", listingError: new Error("listing failed") });
    renderFunnel(flow);

    fireEvent.click(screen.getByRole("button", { name: "I'll do this later" }));

    expect(flow.cancel).toHaveBeenCalledTimes(1);
    expect(flow.retry).not.toHaveBeenCalled();
  });
});
