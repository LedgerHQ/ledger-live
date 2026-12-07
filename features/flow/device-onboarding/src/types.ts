import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { ScreenTracking } from "@features/platform-device-onboarding-analytics";

export type TrackedScreen = Readonly<{ key: string; tracking: ScreenTracking }>;

export type GenuineErrorKind = "declined" | "notGenuine" | "provider" | "network" | "unknown";

/** `fromFirmwareCheck`: the OS version check failed, not the genuine check. */
export type ChecksError = { kind: GenuineErrorKind; fromFirmwareCheck?: boolean };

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
  onContinue: () => void;
  onLeave: () => void;
};
