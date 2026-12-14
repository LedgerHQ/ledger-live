import { renderHook } from "tests/testSetup";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useResumeAfterReconnect, type OnboardingRun } from "@features/platform-device-onboarding";
import { useFirmwareUpdateHandoverAdapter } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter";
import { useDeviceOnboardingRunHost } from "../useDeviceOnboardingRunHost";

jest.mock("@features/platform-device-onboarding", () => ({
  ...jest.requireActual<typeof import("@features/platform-device-onboarding")>(
    "@features/platform-device-onboarding",
  ),
  useResumeAfterReconnect: jest.fn(),
}));

jest.mock("LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter", () => ({
  useFirmwareUpdateHandoverAdapter: jest.fn(),
}));

const liveDevice = { deviceId: "device-id", deviceName: "Nano X", modelId: "nanoX", wired: true };
const sendableEvents = [{ event: { type: "SESSION_READY" } }];
const run = {
  state: "checks.firmwareUpdateDelegated",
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
      .mockReturnValue({ close: closeHandover } as never);
  });

  it("exposes the handover close so the host can end the update drawer", () => {
    const { result } = renderHook(() => useDeviceOnboardingRunHost(run));

    result.current.closeFirmwareHandover();

    expect(closeHandover).toHaveBeenCalledTimes(1);
  });

  it("hands the OS update over to the desktop update flow", () => {
    renderHook(() => useDeviceOnboardingRunHost(run));

    expect(useFirmwareUpdateHandoverAdapter).toHaveBeenCalledWith({
      device: liveDevice,
      machineState: "checks.firmwareUpdateDelegated",
      currentSessionId: "session-1",
      send: run.send,
      onReconnectRequired: run.reconnectAfterUpdate,
    });
  });

  it("resumes the run once the machine can take the replacement session", () => {
    renderHook(() => useDeviceOnboardingRunHost(run));

    expect(useResumeAfterReconnect).toHaveBeenCalledWith({
      sendableEvents,
      hasSession: true,
      send: run.send,
    });
  });

  it("tells the resume hook when the replacement session is gone", () => {
    renderHook(() => useDeviceOnboardingRunHost({ ...run, device: null }));

    expect(useResumeAfterReconnect).toHaveBeenCalledWith(
      expect.objectContaining({ hasSession: false }),
    );
  });
});
