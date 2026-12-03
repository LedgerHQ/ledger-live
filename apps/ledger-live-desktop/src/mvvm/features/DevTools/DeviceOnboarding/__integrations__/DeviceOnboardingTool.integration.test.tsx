import { renderHook } from "tests/testSetup";
import { useDeviceOnboardingRun } from "@features/platform-device-onboarding";
import { useFirmwareUpdateHandoverAdapter } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter";
import { createDeviceOnboardingConnector } from "LLD/features/DeviceOnboarding/utils/deviceConnector";
import { createDeviceOnboardingPorts } from "LLD/features/DeviceOnboarding/utils/ports";
import { useDeviceOnboardingToolSession } from "LLD/features/DevTools/DeviceOnboarding/useDeviceOnboardingTool";

const dmk = { name: "dmk" };
const connector = { connect: jest.fn() };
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

jest.mock("LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter", () => ({
  useFirmwareUpdateHandoverAdapter: jest.fn(),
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
        flags: { offerSync: false },
      }),
    );
  });

  it("hands the OS update over to the desktop update flow", () => {
    renderHook(() => useDeviceOnboardingToolSession());

    expect(useFirmwareUpdateHandoverAdapter).toHaveBeenCalledWith({
      device: liveDevice,
      machineState: "checks.firmwareUpdateDelegated",
      currentSessionId: "session-1",
      send: session.send,
      onReconnectRequired: session.reconnectAfterUpdate,
    });
  });

  it("lets the tool watch every machine update from the actor's creation", () => {
    const { result } = renderHook(() => useDeviceOnboardingToolSession());
    const [{ inspect }] = jest.mocked(useDeviceOnboardingRun).mock.calls[0];

    expect(inspect).toEqual(expect.any(Function));
    expect(result.current.toolState.inspect).toEqual(expect.any(Function));
  });
});
