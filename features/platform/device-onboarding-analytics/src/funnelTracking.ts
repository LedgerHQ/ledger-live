import { getPreviousTrackingPage, overrideExtraProps, track, trackPage } from "@shared/analytics";
import { SeedPath, type DeviceOnboardingContext } from "@features/platform-device-onboarding";

export type TrackingProps = Readonly<Record<string, string | number>>;

/** The device model, as the machine context holds it. It becomes a string only in the payload. */
export type DeviceModelId = DeviceOnboardingContext["deviceModelId"];

export const onboardingPages = {
  genuineCheck: "Genuine Check",
  genuineCheckStarted: "Genuine Check started",
  genuineCheckRefused: "Genuine Check refused on device",
  genuineCheckError: "Genuine Check error",
  genuineCheckSuccess: "Genuine Check success",
  checkOsVersion: "Check OS version",
  osUpdateRequired: "OS update required",
  osUpdateRefusal: "OS update required refusal screen",
  osUpdateUnsupported: "Drawer : OS update unsupported",
  checksSuccess: "Genuine Check & OS success",
  ledgerSync: "Ledger Sync",
  ledgerSyncRefused: "Ledger Sync Refused",
  ledgerSyncSuccess: "Ledger Sync Success",
  skipLedgerSyncConfirmation: "Drawer : Skip Ledger sync confirmation",
  pauseSetupConfirmation: "Drawer : Pause setup confirmation",
  introKaraoke: "Unseeded - Karaoke intro",
  deviceName: "Device Name",
  pinSetup: "Pin setup",
  setupChoice: "Choice of setup",
  newSeedStart: "Secret Recovery Phrase - Start",
  newSeedSuccess: "Secret Recovery Phrase - Success",
  recoveryKeyStart: "Ledger Recovery key setup - Start",
  recoveryKeyRejected: "Ledger Recovery key - Rejected",
  recoveryKeySuccess: "Ledger Recovery key - Success",
  restoreChoice: "Restore - choice of setup",
  restorePhraseStart: "Restore - Secret Recovery Phrase - Start",
  restorePhraseSuccess: "Restore - Secret Recovery Phrase - Success",
  restoreRecoveryKeyStart: "Restore - Ledger Recovery Key - Start",
  restoreRecoveryKeySuccess: "Restore - Ledger Recovery Key - Success",
  restoreRecover: "Restore - Ledger Recover",
  recoverKaraoke: "Karaoke Ledger Recover",
  recoverOnboarding: "Ledger Recover Onboarding",
  recoverSheet: "Ledger Recover bottom sheet",
} as const;

export type OnboardingPage = (typeof onboardingPages)[keyof typeof onboardingPages];

export type ScreenTracking = Readonly<{ category: OnboardingPage }> & TrackingProps;

export const onboardingButtons = {
  initiateGenuineCheck: "Initiate Genuine Check",
  retryGenuineCheck: "Retry genuine check",
  continue: "Continue",
  installUpdate: "Install Ledger OS update",
  skipUpdate: "Skip Ledger OS update",
  activateSync: "Activate sync",
  skip: "Skip",
  learnMore: "Learn more",
  enableSync: "Enable sync",
  yesSkip: "Yes, skip",
  leaveWithoutSaving: "Leave without saving",
  continueSetup: "Continue setup",
  close: "close",
  startSetup: "Start my setup",
  protectWithRecover: "Protect my wallet",
  skipRecover: "Skip for now",
} as const;

export type OnboardingButton = (typeof onboardingButtons)[keyof typeof onboardingButtons];

type OnboardingType = "seeded device" | "unseeded device";

type SeedConfiguration = "already_seeded" | "new_seed" | "restore_seed" | "recover_seed";

/** The properties every event of one onboarding funnel carries. */
export type FunnelProps = Readonly<
  {
    sourceFlow: "onboarding";
    "onboarding type": OnboardingType;
    deviceType: string;
  } & Record<string, string>
>;

/** The firmware read first, and the one read last: they differ after an OS update. */
export type DeviceVersions = Readonly<{
  firmwareVersionOnEntry?: string | null;
  firmwareVersion?: string | null;
}>;

/** Set by a host whose global `platform` is not the plan's: it wins over the app's extras. */
export type FunnelPlatform = Readonly<{ platform?: string }>;

export function deviceVersionProps({
  firmwareVersionOnEntry,
  firmwareVersion,
}: DeviceVersions): Record<string, string> {
  const onEntry = firmwareVersionOnEntry ?? firmwareVersion;
  if (!onEntry) return {};
  const updated = firmwareVersion && firmwareVersion !== onEntry ? firmwareVersion : null;
  return {
    onboardingDeviceVersion: onEntry,
    ...(updated ? { updatedDeviceVersion: updated } : {}),
  };
}

export function seededProps(
  deviceModelId: DeviceModelId,
  versions: DeviceVersions & FunnelPlatform = {},
): FunnelProps {
  return {
    ...(versions.platform ? overrideExtraProps({ platform: versions.platform }, ["platform"]) : {}),
    sourceFlow: "onboarding",
    "onboarding type": "seeded device",
    seedConfiguration: "already_seeded",
    deviceType: deviceModelId,
    ...deviceVersionProps(versions),
  };
}

/** `seedConfiguration` is set once the device reports the setup path. */
export function unseededProps(
  deviceModelId: DeviceModelId,
  seedPath: SeedPath | null,
  versions: DeviceVersions & FunnelPlatform = {},
): FunnelProps {
  const seedConfiguration = toSeedConfiguration(seedPath);
  return {
    ...(versions.platform ? overrideExtraProps({ platform: versions.platform }, ["platform"]) : {}),
    sourceFlow: "onboarding",
    "onboarding type": "unseeded device",
    ...(seedConfiguration ? { seedConfiguration } : {}),
    deviceType: deviceModelId,
    ...deviceVersionProps(versions),
  };
}

const seedConfigurationByPath = {
  [SeedPath.NewSeed]: "new_seed",
  [SeedPath.RestorePhrase]: "restore_seed",
  [SeedPath.RecoveryKey]: "restore_seed",
  [SeedPath.Recover]: "recover_seed",
} as const satisfies Record<SeedPath, SeedConfiguration>;

function toSeedConfiguration(seedPath: SeedPath | null): SeedConfiguration | null {
  return seedPath ? seedConfigurationByPath[seedPath] : null;
}

export function onboardingScreen(
  page: OnboardingPage,
  props: FunnelProps,
  extraProps: TrackingProps = {},
): ScreenTracking {
  return { category: page, ...props, ...extraProps };
}

export function withSource<T extends object>(props: T): T & { source?: string } {
  const source = getPreviousTrackingPage();
  return source ? { source, ...props } : props;
}

export function trackOnboardingPage(
  page: OnboardingPage,
  props: FunnelProps,
  extraProps: TrackingProps = {},
): void {
  trackPage(
    { category: page, props: { ...props, ...extraProps } },
    { updateRoutes: true, refreshSource: true },
  );
}

export function trackOnboardingClick(
  button: OnboardingButton,
  props: FunnelProps,
  extraProps: TrackingProps = {},
): void {
  track("button_clicked", withSource({ ...props, ...extraProps, button }));
}
