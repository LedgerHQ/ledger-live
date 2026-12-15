import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { OnboardingRun } from "@features/platform-device-onboarding";
import { useResumeAfterReconnect } from "@features/platform-device-onboarding";
import { useFirmwareUpdateHandoverAdapter } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter";

/** The OS update goes to the update drawer, and a replacement session resumes the run. */
export function useDeviceOnboardingRunHost(run: OnboardingRun<Device>) {
  useResumeAfterReconnect({
    sendableEvents: run.sendableEvents,
    hasSession: run.device !== null,
    send: run.send,
  });
  const { close } = useFirmwareUpdateHandoverAdapter({
    device: run.liveDevice,
    machineState: run.state,
    currentSessionId: run.device?.sessionId ?? null,
    send: run.send,
    onReconnectRequired: run.reconnectAfterUpdate,
  });
  return { closeFirmwareHandover: close };
}
