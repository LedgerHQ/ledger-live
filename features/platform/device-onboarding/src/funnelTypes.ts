import type { DeviceOnboardingStatus, OnboardingDevice, OnboardingRun } from "./runTypes";

export type MachineInputKey = "offerSync" | "connectSeededDevice" | "connectUnseededDevice";

export type MachineInputs = Readonly<Record<MachineInputKey, boolean>>;

/** What the funnel host reads from the run: the machine, the device it watches, and how to drive it. */
export type DeviceOnboardingFunnelRun = Pick<
  OnboardingRun<OnboardingDevice>,
  | "state"
  | "context"
  | "snapshot"
  | "device"
  | "liveDevice"
  | "status"
  | "error"
  | "actorRef"
  | "send"
  | "connect"
  | "abortFirmwareReconnect"
>;

/** What a funnel host receives while a run is open. */
export type DeviceOnboardingFunnelProps = Readonly<{
  wasReadOnlyAtEntry: boolean;
  /** Whether exits are applied. The QA tool can turn them off. */
  applyExits: boolean;
  status: DeviceOnboardingStatus;
  /** Why the last connection attempt failed, while the run is idle after a failure. */
  error: string | null;
  canContinue: boolean;
  run: DeviceOnboardingFunnelRun;
  onContinue: () => void;
  onRetry: () => void;
  onClose: () => void;
  closeFirmwareHandover?: () => void;
  onDismissFunnel?: () => void;
}>;
