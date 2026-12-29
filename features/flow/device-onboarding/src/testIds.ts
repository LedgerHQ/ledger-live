import type { SetupStageDetail, SetupStageKind } from "./logic/toSetupStage";

export const recoverRestoreTestIds = {
  screen: "device-onboarding-recover-restore",
  glow: "device-onboarding-recover-restore-glow",
  close: "device-onboarding-recover-restore-close",
  continue: "device-onboarding-recover-restore-continue",
} as const;

export const recoverNewSeedTestIds = {
  screen: "device-onboarding-recover",
  close: "device-onboarding-recover-close",
  protect: "device-onboarding-recover-protect",
  skip: "device-onboarding-recover-skip",
  sheet: "device-onboarding-recover-sheet",
  sheetContent: "device-onboarding-recover-sheet-content",
  sheetStart: "device-onboarding-recover-sheet-start",
  sheetRemind: "device-onboarding-recover-sheet-remind",
} as const;

export const successKaraokeTestIds = {
  screen: "device-onboarding-success-karaoke",
} as const;

export const selectDeviceGroupTestIds = {
  screen: "device-onboarding-select-device",
  glow: "device-onboarding-select-device-glow",
} as const;

export const unseededIntroKaraokeTestIds = {
  screen: "device-onboarding-karaoke",
  close: "device-onboarding-karaoke-close",
  action: "device-onboarding-karaoke-action",
} as const;

export const unseededSuccessKaraokeTestIds = {
  ...successKaraokeTestIds,
  action: "device-onboarding-success-karaoke-action",
} as const;

export const quitConfirmationTestIds = {
  sheet: "device-onboarding-quit-confirmation",
  continue: "device-onboarding-quit-confirmation-continue",
  leave: "device-onboarding-quit-confirmation-leave",
} as const;

export const funnelTestIds = {
  unlockSheet: "device-onboarding-unlock-sheet",
  powerOnSheet: "device-onboarding-power-on-sheet",
} as const;

export const checksTestIds = {
  screen: "device-onboarding-checks",
  start: "device-onboarding-checks-start",
  continue: "device-onboarding-checks-continue",
  quit: "device-onboarding-checks-quit",
  allowSheet: "device-onboarding-checks-allow-sheet",
  installUpdate: "device-onboarding-checks-install-update",
  skipUpdate: "device-onboarding-checks-skip-update",
  declinedSheet: "device-onboarding-checks-declined-sheet",
  networkSheet: "device-onboarding-checks-network-sheet",
  unknownSheet: "device-onboarding-checks-unknown-sheet",
  providerSheet: "device-onboarding-checks-provider-sheet",
  notGenuineSheet: "device-onboarding-checks-not-genuine-sheet",
} as const;

export const setupTestIds = {
  screen: "device-onboarding-setup",
  close: "device-onboarding-setup-close",
  start: "device-onboarding-setup-start",
  contactSupport: "device-onboarding-setup-contact-support",
  stepper: "device-onboarding-setup-stepper",
  glow: "device-onboarding-setup-glow",
  stageTitle: "device-onboarding-setup-stage-title",
  stageDescription: "device-onboarding-setup-stage-description",
  stageLoading: "device-onboarding-setup-stage-loading",
  stageSuccess: "device-onboarding-setup-stage-success",
  allowSheet: "device-onboarding-setup-allow-sheet",
  declinedSheet: "device-onboarding-setup-declined-sheet",
  networkSheet: "device-onboarding-setup-network-sheet",
  unknownSheet: "device-onboarding-setup-unknown-sheet",
  providerSheet: "device-onboarding-setup-provider-sheet",
  notGenuineSheet: "device-onboarding-setup-not-genuine-sheet",
} as const;

export const syncOfferTestIds = {
  screen: "device-onboarding-sync-offer",
  glow: "device-onboarding-sync-offer-glow",
  activate: "device-onboarding-sync-offer-activate",
  skip: "device-onboarding-sync-offer-skip",
  learnMore: "device-onboarding-sync-offer-learn-more",
  quit: "device-onboarding-sync-offer-quit",
  continue: "device-onboarding-sync-offer-continue",
} as const;

export const reconnectSheetTestIds = {
  reconnecting: "device-onboarding-reconnecting-sheet",
  failed: "device-onboarding-reconnect-failed-sheet",
  retry: "device-onboarding-reconnect-retry",
  help: "device-onboarding-reconnect-help",
} as const;

export const updateOfferTestIds = {
  offerSheet: "device-onboarding-update-offer-sheet",
  offerUpdate: "device-onboarding-update-offer-update",
  skipSheet: "device-onboarding-update-skip-sheet",
  skipUpdate: "device-onboarding-update-skip-update",
  skipConfirm: "device-onboarding-update-skip-confirm",
} as const;

export const setupInfoTestIds = {
  card: "device-onboarding-setup-info-card",
  cardChevron: "device-onboarding-setup-info-card-chevron",
  sheet: "device-onboarding-setup-info-sheet",
  sheetLink: "device-onboarding-setup-info-sheet-link",
} as const;

export const setupStepperTestIds = {
  stepper: setupTestIds.stepper,
  stageTitle: setupTestIds.stageTitle,
  stageDescription: setupTestIds.stageDescription,
  stageLoading: setupTestIds.stageLoading,
  stageSuccess: setupTestIds.stageSuccess,
} as const;

export const stageTitleTestId = (kind: SetupStageKind) =>
  `${setupStepperTestIds.stageTitle}-${kind}`;

export const stageDescriptionTestId = (kind: SetupStageKind, detail?: SetupStageDetail) =>
  [setupStepperTestIds.stageDescription, kind, detail].filter(Boolean).join("-");
