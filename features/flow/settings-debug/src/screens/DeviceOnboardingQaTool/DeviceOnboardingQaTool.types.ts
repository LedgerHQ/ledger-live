import type { ReactNode } from "react";
import type {
  DeviceOnboardingExitReason,
  DeviceOnboardingStatus,
  OnboardingDevice,
  OnboardingRun,
  UseDeviceOnboardingRunInput,
} from "@features/platform-device-onboarding";

export type MachineInputKey = "offerSync" | "connectSeededDevice" | "connectUnseededDevice";

export type MachineInputs = Readonly<Record<MachineInputKey, boolean>>;

export type QaExit = Readonly<{
  reason: DeviceOnboardingExitReason;
  deviceModelId: string;
  sessionId: string;
}>;

/** What the funnel slot of the tool receives while a run is open. */
export type DeviceOnboardingQaFunnelProps = Readonly<{
  wasReadOnlyAtEntry: boolean;
  /** Whether the QA switch "Apply exits" is on. The host decides what to do with it. */
  applyExits: boolean;
  status: DeviceOnboardingStatus;
  /** Why the last connection attempt failed, while the run is idle after a failure. */
  error: string | null;
  canContinue: boolean;
  onContinue: () => void;
  onRetry: () => void;
  onClose: () => void;
}>;

/**
 * What the app provides to the device onboarding QA tool, desktop only. `THostState` is what the
 * app's run host returns: the tool passes it to the funnel, and does not read it.
 */
export type DeviceOnboardingQaToolPort<
  TDevice extends OnboardingDevice = OnboardingDevice,
  THostState = void,
> = Readonly<{
  dmk: UseDeviceOnboardingRunInput<TDevice>["dmk"];
  connector: UseDeviceOnboardingRunInput<TDevice>["connector"];
  createPorts: UseDeviceOnboardingRunInput<TDevice>["createPorts"];
  releaseRejectedConnection: UseDeviceOnboardingRunInput<TDevice>["releaseRejectedConnection"];
  initialMachineInputs: MachineInputs;
  isReadOnly: boolean;
  /**
   * A stable hook the tool calls every render with the run and its connector, for what the app
   * does around it.
   */
  useRunHost: (
    run: OnboardingRun<TDevice>,
    connector: UseDeviceOnboardingRunInput<TDevice>["connector"],
  ) => THostState;
}>;

export type DeviceOnboardingQaToolProps<
  TDevice extends OnboardingDevice = OnboardingDevice,
  THostState = void,
> = Readonly<{
  port: DeviceOnboardingQaToolPort<TDevice, THostState>;
  renderFunnel: (funnel: DeviceOnboardingQaFunnelProps, host: THostState) => ReactNode;
  onOpenPreview?: () => void;
  onBack?: () => void;
  testID?: string;
}>;
