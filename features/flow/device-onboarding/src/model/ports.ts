import type { ReactNode } from "react";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";

export type CounterfeitWarningSlotProps = Readonly<{
  isOpen: boolean;
  /** True while another sheet hides the drawer: its close is not the user's. */
  isSuspended: boolean;
  deviceModelId: DeviceModelId;
  onProceed: () => void;
  onDismiss: () => void;
}>;

/** What only the app knows. The app builds it once and mounts it with the provider. */
export type DeviceOnboardingFlowPorts = Readonly<{
  /** Slot for the app's counterfeit warning drawer, shared with the legacy onboarding. */
  renderCounterfeitWarning: (props: CounterfeitWarningSlotProps) => ReactNode;
}>;
