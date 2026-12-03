import type { ReactNode } from "react";
import type {
  DeviceOnboardingExitReason,
  DeviceOnboardingStatus,
  OnboardingDevice,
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
  status: DeviceOnboardingStatus;
  canContinue: boolean;
  onContinue: () => void;
  onClose: () => void;
}>;

/** What the app provides to the device onboarding QA tool, desktop only. */
export type DeviceOnboardingQaToolPort<TDevice extends OnboardingDevice = OnboardingDevice> =
  Readonly<{
    dmk: UseDeviceOnboardingRunInput<TDevice>["dmk"];
    connector: UseDeviceOnboardingRunInput<TDevice>["connector"];
    createPorts: UseDeviceOnboardingRunInput<TDevice>["createPorts"];
    initialMachineInputs: MachineInputs;
    isReadOnly: boolean;
  }>;

export type DeviceOnboardingQaToolProps<TDevice extends OnboardingDevice = OnboardingDevice> =
  Readonly<{
    port: DeviceOnboardingQaToolPort<TDevice>;
    renderFunnel: (funnel: DeviceOnboardingQaFunnelProps) => ReactNode;
    onBack?: () => void;
    testID?: string;
  }>;
