import type {
  DeviceManagementKit,
  DeviceModelId,
  DeviceSessionId,
  GetOsVersionResponse,
  GenuineCheckDAOutput,
} from "@ledgerhq/device-management-kit";
import type { OsUpdate } from "@ledgerhq/dmk-ledger-wallet";

/** Named with the values DMK's decoding returns, so reading one is a membership check and not a translation. */
export const OnboardingStep = {
  WelcomeScreen1: "welcome-screen-1",
  WelcomeScreen2: "welcome-screen-2",
  WelcomeScreen3: "welcome-screen-3",
  WelcomeScreen4: "welcome-screen-4",
  WelcomeScreenReminder: "welcome-screen-reminder",
  OnboardingEarlyCheck: "onboarding-status-check",
  ChooseName: "choose-name",
  Pin: "pin",
  SetupChoice: "setup-choice",
  SetupChoiceRestore: "setup-restore-choice",
  NewDevice: "new-device",
  NewDeviceConfirming: "confirm-new-device",
  RestoreSeed: "restore-recovery-phrase",
  RecoverRestore: "restore-recover-backup",
  RestoreCharon: "restore-with-rk",
  SafetyWarning: "safety-warning",
  Ready: "device-is-ready",
} as const;

export type OnboardingStep = (typeof OnboardingStep)[keyof typeof OnboardingStep];

export const SeedPath = {
  NewSeed: "newSeed",
  RestorePhrase: "restorePhrase",
  Recover: "recover",
  RecoveryKey: "recoveryKey",
} as const;

export type SeedPath = (typeof SeedPath)[keyof typeof SeedPath];

export const RecoveryKeyStatus = {
  None: "none",
  Unknown: "unknown",
  Rejected: "rejected",
  Choice: "choice",
  Running: "running",
  Naming: "naming",
  Ready: "ready",
} as const;

export type RecoveryKeyStatus = (typeof RecoveryKeyStatus)[keyof typeof RecoveryKeyStatus];

const recoveryKeyBackupInProgress = new Set<RecoveryKeyStatus>([
  RecoveryKeyStatus.Choice,
  RecoveryKeyStatus.Running,
  RecoveryKeyStatus.Naming,
]);

export function isRecoveryKeyBackupInProgress(status: RecoveryKeyStatus | null): boolean {
  return status !== null && recoveryKeyBackupInProgress.has(status);
}

export type SeedPhraseWordCount = 12 | 18 | 24;

/**
 * Carried untouched so the app can pick a drawer the machine knows nothing about: an unreachable
 * backend and a forced My Ledger provider both arrive as an `HttpFetchApiError`, and only the app
 * holds the provider setting that tells them apart.
 */
export type GenuineCheckFailure = unknown;

export type DeviceOnboardingState = {
  isOnboarded: boolean;
  isInRecoveryMode: boolean;
  managerAllowed: boolean;
  currentOnboardingStep: OnboardingStep;
  seedWordIndex: number;
  seedPhraseWordCount: SeedPhraseWordCount;
  recoveryKeyStatus: RecoveryKeyStatus | null;
};

export type OnboardingEvent =
  | { type: "SESSION_READY"; sessionId: DeviceSessionId }
  /** The host moved to a new session mid-run, before the flow reached SESSION_READY. */
  | { type: "SESSION_CHANGED"; sessionId: DeviceSessionId }
  | { type: "LOCKED" }
  | { type: "UNLOCKED"; output?: GetOsVersionResponse }
  | { type: "TRANSPORT_LOST" }
  | { type: "STEP_CHANGED"; state: DeviceOnboardingState }
  | { type: "DEVICE_STATE_READ"; state: DeviceOnboardingState; firmwareVersion: string }
  | {
      type: "DEVICE_STATE_UNREADABLE";
      isOnboarded: boolean;
      isInRecoveryMode: boolean;
      firmwareVersion: string;
    }
  | { type: "DEVICE_STATE_FAILED"; output: unknown }
  | { type: "DEVICE_IN_BOOTLOADER"; output: string }
  | { type: "DEVICE_IN_OSU"; output: string }
  | { type: "EARLY_CHECK_TOGGLED" }
  | { type: "EARLY_CHECK_UNAVAILABLE"; output: unknown }
  | { type: "ALLOW_SECURE_CONNECTION_REQUESTED" }
  | { type: "SECURE_CONNECTION_ALLOWED" }
  | { type: "GENUINE_CHECK_PASSED"; output: GenuineCheckDAOutput }
  | { type: "GENUINE_CHECK_REFUSED"; failure: GenuineCheckFailure }
  | { type: "GENUINE_CHECK_FAILED"; failure: GenuineCheckFailure }
  | { type: "DEVICE_NOT_GENUINE"; failure: GenuineCheckFailure }
  | { type: "SECURE_CHANNEL_LOST"; failure: GenuineCheckFailure }
  | { type: "FIRMWARE_UP_TO_DATE" }
  | {
      type: "FIRMWARE_UPDATE_AVAILABLE";
      output: { availableUpdate: AvailableFirmwareUpdate };
    }
  | { type: "FIRMWARE_CHECK_FAILED"; output: unknown }
  | {
      type: "FIRMWARE_UPDATE_FLOW_CLOSED";
      sessionId: DeviceSessionId;
      reason: FirmwareUpdateFlowCloseReason;
    }
  | {
      type: "FIRMWARE_UPDATE_RECONNECT_REQUIRED";
      /** Whether the user finished the update. `false` means they left the update flow without it. */
      updated?: boolean;
    }
  | { type: "RETRY" }
  | { type: "SKIP" }
  | { type: "CLOSE" }
  | { type: "QUIT" }
  | { type: "CONTINUE" }
  | { type: "USER_ACCEPT" }
  | { type: "USER_DECLINE" }
  | { type: "PAUSE_POLLING" }
  | { type: "RESUME_POLLING" }
  | { type: "POLLING_PAUSED" };

export type GenuineFailureEvent = Extract<
  OnboardingEvent,
  {
    type:
      | "GENUINE_CHECK_REFUSED"
      | "GENUINE_CHECK_FAILED"
      | "DEVICE_NOT_GENUINE"
      | "SECURE_CHANNEL_LOST";
  }
>;

export type GenuineFailureReport = {
  kind: GenuineFailureEvent["type"];
  failure: GenuineCheckFailure;
};

export type GenuineVerdict = {
  sessionId: DeviceSessionId;
  isGenuine: boolean;
};

export type DeviceOnboardingInput = {
  dmk: DeviceManagementKit;
  /**
   * The session the machine talks to. It changes only through SESSION_READY, SESSION_CHANGED or
   * FIRMWARE_UPDATE_FLOW_CLOSED. FIRMWARE_UPDATE_RECONNECT_REQUIRED waits for the next one.
   */
  sessionId: DeviceSessionId;
  deviceId: string;
  deviceModelId: DeviceModelId;
  offerSync: boolean;
  /** The host runs the new flow for unseeded devices. Without it, they go to legacy. */
  connectUnseededDevice?: boolean;
  /** The host runs the new flow for seeded devices. Without it, they go to legacy. */
  connectSeededDevice?: boolean;
};

/** Why the host's update flow ended without a reboot: the user left it after it opened, or it never opened. */
export type FirmwareUpdateFlowCloseReason = "userClosed" | "neverOpened";

export type AvailableFirmwareUpdate = OsUpdate;

export type FirmwareCheck =
  | { kind: "upToDate" }
  | { kind: "declined" }
  | { kind: "skipped" }
  /** Held back until the device is seeded: its firmware cannot update before. */
  | { kind: "deferred" }
  | { kind: "offered"; update: AvailableFirmwareUpdate };

export type DeviceOnboardingContext = Omit<
  DeviceOnboardingInput,
  "connectUnseededDevice" | "connectSeededDevice"
> & {
  connectUnseededDevice: boolean;
  connectSeededDevice: boolean;
  lastDeviceState: DeviceOnboardingState | null;
  firmwareVersion: string | null;
  hasStarted: boolean;
  isOnboarded: boolean;
  onboardedOnEntry: boolean | null;
  firmwareVersionOnEntry: string | null;
  genuineVerdict: GenuineVerdict | null;
  lastGenuineFailure: GenuineFailureReport | null;
  onEarlyCheckScreen: boolean;
  checksPaused: boolean;
  /** True once seed polling has stopped for the Recover Live App. */
  pollingPaused: boolean;
  /** Session whose success screen the user already left. A new session asks again. */
  successAcknowledgedOnSession: DeviceSessionId | null;
  firmware: FirmwareCheck | null;
  /** Firmware version the user declined or skipped the update on. A device read on another version is checked again. */
  dismissedFirmwareVersion: string | null;
  returningFromFirmwareUpdate: boolean;
  /**
   * The user left the update screen without updating: the next offer asks to confirm the skip.
   * It stays until the update is answered.
   */
  skipNeedsConfirmation: boolean;
  /** Survives a new session, unlike a deferred firmware check: the update still runs once the device is set up. */
  updateAfterSetup: boolean;
  currentSetupStep: OnboardingStep | null;
  seedPath: SeedPath | null;
  recoveryKeyBackupOpen: boolean;
};

export type DeviceOnboardingExitReason =
  | "completed"
  | "offerLedgerSync"
  | "resumeFirmwareUpdate"
  | "legacyFallback"
  | "userQuit";

export type DeviceOnboardingOutput = {
  sessionId: DeviceSessionId;
  device: {
    id: string;
    modelId: DeviceModelId;
  };
  reason: DeviceOnboardingExitReason;
};
