import type { ReactNode } from "react";
import type { MachineInputKey } from "@features/platform-device-onboarding";
import type { DeviceOnboardingQaFunnelProps, QaExit } from "./DeviceOnboardingQaTool.types";

export type DeviceOnboardingQaSwitchViewProps = Readonly<{
  name: string;
  label: string;
  selected: boolean;
  onChange: (selected: boolean) => void;
  explanation?: string;
}>;

export type DeviceOnboardingQaMachineInputViewProps = Readonly<
  DeviceOnboardingQaSwitchViewProps & { id: MachineInputKey }
>;

export type DeviceOnboardingQaExitViewProps = Readonly<{
  title: string;
  emptyLabel: string;
  exit: QaExit | null;
  reasonLabel: string;
  modelLabel: string;
  sessionLabel: string;
}>;

export type DeviceOnboardingQaToolViewProps = Readonly<{
  header?: Readonly<{ title: string; backLabel: string; onBack: () => void }>;
  machineInputs: readonly DeviceOnboardingQaMachineInputViewProps[];
  applyExits: DeviceOnboardingQaSwitchViewProps;
  connectLabel: string;
  exit: DeviceOnboardingQaExitViewProps;
  funnel: DeviceOnboardingQaFunnelProps | null;
  renderFunnel: (funnel: DeviceOnboardingQaFunnelProps) => ReactNode;
  preview?: Readonly<{ label: string; onOpen: () => void }>;
  onStart: () => void;
  testID?: string;
}>;
