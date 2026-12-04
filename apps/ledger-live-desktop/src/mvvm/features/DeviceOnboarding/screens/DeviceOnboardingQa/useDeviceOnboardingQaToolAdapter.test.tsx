import { renderHook } from "tests/testSetup";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { OnboardingRun } from "@features/platform-device-onboarding";
import { useFirmwareUpdateHandoverAdapter } from "../../hooks/useFirmwareUpdateHandoverAdapter";
import { useResumeAfterReconnect } from "../../hooks/useResumeAfterReconnect";
import { useDeviceOnboardingQaToolAdapter } from "./useDeviceOnboardingQaToolAdapter";

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  getDeviceManagementKit: () => ({}),
}));

jest.mock("../../hooks/useFirmwareUpdateHandoverAdapter", () => ({
  useFirmwareUpdateHandoverAdapter: jest.fn(),
}));

jest.mock("../../hooks/useResumeAfterReconnect", () => ({
  useResumeAfterReconnect: jest.fn(),
}));

const liveDevice = { deviceId: "device-id", deviceName: "Nano X", modelId: "nanoX", wired: true };
const run = {
  state: "checks.firmwareUpdateDelegated",
  device: { name: "Nano X", modelId: "nanoX", sessionId: "session-1", wired: true },
  liveDevice,
  send: jest.fn(),
  reconnectAfterUpdate: jest.fn(),
} as unknown as OnboardingRun<Device>;

describe("useDeviceOnboardingQaToolAdapter", () => {
  beforeEach(() => jest.clearAllMocks());

  it("hands the OS update over to the desktop update flow", () => {
    const { result } = renderHook(() => useDeviceOnboardingQaToolAdapter());

    renderHook(() => result.current.useRunHost(run));

    expect(useFirmwareUpdateHandoverAdapter).toHaveBeenCalledWith({
      device: liveDevice,
      machineState: "checks.firmwareUpdateDelegated",
      currentSessionId: "session-1",
      send: run.send,
      onReconnectRequired: run.reconnectAfterUpdate,
    });
  });

  it("resumes the run once a replacement session is watched", () => {
    const { result } = renderHook(() => useDeviceOnboardingQaToolAdapter());

    renderHook(() => result.current.useRunHost(run));

    expect(useResumeAfterReconnect).toHaveBeenCalledWith({
      machineState: "checks.firmwareUpdateDelegated",
      hasSession: true,
      send: run.send,
    });
  });
});
