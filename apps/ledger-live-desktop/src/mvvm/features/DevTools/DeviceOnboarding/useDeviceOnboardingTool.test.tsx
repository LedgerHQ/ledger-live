import React from "react";
import { render, renderHook, screen } from "tests/testSetup";
import { useDeviceOnboardingRun } from "@features/platform-device-onboarding";
import { useDeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { createDeviceOnboardingConnector } from "LLD/features/DeviceOnboarding/utils/deviceConnector";
import { createDeviceOnboardingPorts } from "LLD/features/DeviceOnboarding/utils/ports";
import { useDeviceOnboardingTool, useDeviceOnboardingToolSession } from "./useDeviceOnboardingTool";

const dmk = { name: "dmk" };
const connector = { connect: jest.fn(), adopt: jest.fn() };
const liveDevice = { deviceId: "device-id", deviceName: "Nano X", modelId: "nanoX", wired: true };
const session = {
  state: "checks.firmwareUpdateDelegated",
  device: { name: "Nano X", modelId: "nanoX", sessionId: "session-1", wired: true },
  liveDevice,
  send: jest.fn(),
  reconnectAfterUpdate: jest.fn(),
  snapshot: null,
  portsRef: { current: null },
};

jest.mock("@features/platform-device-onboarding", () => ({
  ...jest.requireActual<typeof import("@features/platform-device-onboarding")>(
    "@features/platform-device-onboarding",
  ),
  useDeviceOnboardingRun: jest.fn(),
}));

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  getDeviceManagementKit: () => dmk,
}));

jest.mock("LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost", () => ({
  useDeviceOnboardingRunHost: jest.fn(),
}));

jest.mock("LLD/features/DeviceOnboarding/utils/deviceConnector", () => ({
  createDeviceOnboardingConnector: jest.fn(),
}));

jest.mock("~/renderer/mockServerTransport", () => ({
  isMockServerTransportEnabled: () => true,
}));

describe("useDeviceOnboardingToolSession", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(createDeviceOnboardingConnector).mockReturnValue(connector);
    jest.mocked(useDeviceOnboardingRun).mockReturnValue(session as never);
  });

  it("runs the machine on the desktop connector and ports, without offering Ledger Sync", () => {
    renderHook(() => useDeviceOnboardingToolSession());

    expect(createDeviceOnboardingConnector).toHaveBeenCalledWith({ isMockServerEnabled: true });
    expect(useDeviceOnboardingRun).toHaveBeenCalledWith(
      expect.objectContaining({
        dmk,
        connector,
        createPorts: createDeviceOnboardingPorts,
        flags: { offerSync: false, connectSeededDevice: false, connectUnseededDevice: false },
      }),
    );
  });

  it("runs the desktop wiring around the session through the run host", () => {
    renderHook(() => useDeviceOnboardingToolSession());

    expect(useDeviceOnboardingRunHost).toHaveBeenCalledWith(session, expect.anything());
  });

  it("lets the tool watch every machine update from the actor's creation", () => {
    const { result } = renderHook(() => useDeviceOnboardingToolSession());
    const [{ inspect }] = jest.mocked(useDeviceOnboardingRun).mock.calls[0];

    expect(inspect).toEqual(expect.any(Function));
    expect(result.current.toolState.inspect).toEqual(expect.any(Function));
  });

  it("mounts the OS update dialogs the run waits on, so the devtool shows the allow manager", () => {
    jest.mocked(useDeviceOnboardingRunHost).mockReturnValue({
      machineState: "checks.firmwareUpdateDelegated",
      context: null,
      sessionDevice: session.device,
      send: jest.fn(),
      updateFlow: {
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
      },
    } as never);

    const { result } = renderHook(() => useDeviceOnboardingTool());
    render(<>{result.current.updateDialogs}</>);

    expect(screen.getByTestId("allow-manager-dialog")).toBeVisible();
  });
});
