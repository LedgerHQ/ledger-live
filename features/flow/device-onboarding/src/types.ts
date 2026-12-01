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
  | "pin"
  | "recoveryPhrase"
  | "restoreChoice"
  | "recoveryKey"
  | "restoreRecoveryKey";
