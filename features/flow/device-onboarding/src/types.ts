import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { ScreenTracking } from "@features/platform-device-onboarding-analytics";

export type TrackedScreen = Readonly<{ key: string; tracking: ScreenTracking }>;

export type GenuineErrorKind = "declined" | "notGenuine" | "provider" | "network" | "unknown";

export type ChecksScreenState =
  | "synchronizing"
  | "idle"
  | "awaitingAllow"
  | "checking"
  | "updating"
  | "succeeded";

export type UpdateStep =
  | "offerSheet"
  | "decisionScreen"
  | "unsupportedUsbDrawer"
  | "unsupportedNotEligibleDrawer";

export type SetupInfoCard =
  | "setupChoice"
  | "recoveryPhrase"
  | "restoreChoice"
  | "recoveryKey"
  | "restoreRecoveryKey";

export type OnboardingDevice = Readonly<{
  id: string;
  name: string | null;
  modelId: DeviceModelId;
  wired: boolean;
}>;

export type QuitConfirmationModel = {
  isOpen: boolean;
  stepName: string;
  /** Set by the host that tracks the funnel: the dialog then sends its page while it is open. */
  screenTracking?: ScreenTracking | null;
  onContinue: () => void;
  /** Closes the dialog without pressing Continue (header cross, Escape, backdrop). Defaults to `onContinue`. */
  onDismiss?: () => void;
  onLeave: () => void;
};
