import { renderHook } from "tests/testSetup";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  useResumeAfterReconnect,
  type DeviceOnboardingConnector,
  type OnboardingRun,
} from "@features/platform-device-onboarding";
import { useFirmwareUpdateHandoverAdapter } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter";
import { useDeviceOnboardingRunHost } from "./useDeviceOnboardingRunHost";

jest.mock("@features/platform-device-onboarding", () => ({
  ...jest.requireActual<typeof import("@features/platform-device-onboarding")>(
    "@features/platform-device-onboarding",
  ),
  useResumeAfterReconnect: jest.fn(),
}));

const mockUpdateFlow = { phase: "idle", reset: jest.fn() };

jest.mock("LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter", () => ({
  useFirmwareUpdateHandoverAdapter: jest.fn(() => ({
    close: jest.fn(),
    updateFlow: mockUpdateFlow,
  })),
}));

const liveDevice = { deviceId: "device-id", deviceName: "Nano X", modelId: "nanoX", wired: true };
const sendableEvents = [{ event: { type: "SESSION_READY" } }];
const connector = { connect: jest.fn() } as unknown as DeviceOnboardingConnector<Device>;
const context = { onboardedOnEntry: true, returningFromFirmwareUpdate: true };
const run = {
  state: "checks.firmwareUpdateDelegated",
  context,
  device: { name: "Nano X", modelId: "nanoX", sessionId: "session-1", wired: true },
  liveDevice,
  sendableEvents,
  send: jest.fn(),
  reconnectAfterUpdate: jest.fn(),
} as unknown as OnboardingRun<Device>;

describe("useDeviceOnboardingRunHost", () => {
  const closeHandover = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .mocked(useFirmwareUpdateHandoverAdapter)
      .mockReturnValue({ close: closeHandover, updateFlow: mockUpdateFlow } as never);
  });

  it("exposes the handover close so the host can end the update drawer", () => {
    const { result } = renderHook(() => useDeviceOnboardingRunHost(run, connector));

    result.current.closeFirmwareHandover();

    expect(closeHandover).toHaveBeenCalledTimes(1);
  });

  it("hands the OS update over to the apps restore flow, with the connector", () => {
    renderHook(() => useDeviceOnboardingRunHost(run, connector));

    expect(useFirmwareUpdateHandoverAdapter).toHaveBeenCalledWith({
      device: liveDevice,
      connector,
      machineState: "checks.firmwareUpdateDelegated",
      currentSessionId: "session-1",
      send: run.send,
      onReconnectRequired: run.reconnectAfterUpdate,
    });
  });

  it("gives the funnel the run state and the update flow", () => {
    const { result } = renderHook(() => useDeviceOnboardingRunHost(run, connector));

    expect(result.current).toEqual({
      machineState: "checks.firmwareUpdateDelegated",
      context,
      sessionDevice: run.device,
      send: run.send,
      updateFlow: mockUpdateFlow,
      closeFirmwareHandover: closeHandover,
    });
  });

  it("resumes the run once the machine can take the replacement session", () => {
    renderHook(() => useDeviceOnboardingRunHost(run, connector));

    expect(useResumeAfterReconnect).toHaveBeenCalledWith({
      sendableEvents,
      hasSession: true,
      send: run.send,
    });
  });

  it("tells the resume hook when the replacement session is gone", () => {
    renderHook(() => useDeviceOnboardingRunHost({ ...run, device: null }, connector));

    expect(useResumeAfterReconnect).toHaveBeenCalledWith(
      expect.objectContaining({ hasSession: false }),
    );
  });
});
