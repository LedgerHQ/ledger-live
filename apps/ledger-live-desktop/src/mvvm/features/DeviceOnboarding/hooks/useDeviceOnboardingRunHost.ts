import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  useResumeAfterReconnect,
  type DeviceOnboardingConnector,
  type DeviceOnboardingSessionDevice,
  type OnboardingRun,
  type WatchedOnboardingContext,
} from "@features/platform-device-onboarding";
import type { FirmwareUpdateWithAppsRestore } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateWithAppsRestore";
import { useFirmwareUpdateHandoverAdapter } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter";

/** What the QA funnel gets from the run host: the run's state and the OS update flow. */
export type DeviceOnboardingRunHost = Readonly<{
  machineState: string | null;
  context: WatchedOnboardingContext | null;
  /** The session device, as the checks screen shows it. */
  sessionDevice: DeviceOnboardingSessionDevice | null;
  send: OnboardingRun<Device>["send"];
  updateFlow: FirmwareUpdateWithAppsRestore;
  closeFirmwareHandover: () => void;
}>;

/** The OS update goes to the apps restore flow, and a replacement session resumes the run. */
export function useDeviceOnboardingRunHost(
  run: OnboardingRun<Device>,
  connector: DeviceOnboardingConnector<Device>,
): DeviceOnboardingRunHost {
  useResumeAfterReconnect({
    sendableEvents: run.sendableEvents,
    hasSession: run.device !== null,
    send: run.send,
  });
  const { close, updateFlow } = useFirmwareUpdateHandoverAdapter({
    device: run.liveDevice,
    connector,
    machineState: run.state,
    currentSessionId: run.device?.sessionId ?? null,
    send: run.send,
    onReconnectRequired: run.reconnectAfterUpdate,
  });

  return {
    machineState: run.state,
    context: run.context ?? null,
    sessionDevice: run.device,
    send: run.send,
    updateFlow,
    closeFirmwareHandover: close,
  };
}
