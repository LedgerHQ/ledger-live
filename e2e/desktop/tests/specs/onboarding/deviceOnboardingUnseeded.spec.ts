import test from "tests/fixtures/mockServerDevice";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { deviceTagsWithoutLNS } from "tests/utils/tagsUtils";
import { deviceOnboardingUnseededFlags } from "tests/utils/featureFlagUtils";
import { FRESH_INSTALL_SETTINGS } from "tests/utils/userdata";

const FUNNEL_TAGS = ["@onboarding", ...deviceTagsWithoutLNS()];
const COUNTERFEIT_TAGS = ["@onboarding", "@NanoSP", "@NanoX"];
const TMS_TO_ASSIGN = "B2CQA-0000";

const UNSEEDED_DEVICE = {
  teamOwner: Team.ENGAGEMENT,
  freshInstall: true,
  settings: FRESH_INSTALL_SETTINGS,
  mockDeviceParams: { onboarded: false },
};

test.describe("Device onboarding funnel - unseeded device, new seed", () => {
  test.use({ ...UNSEEDED_DEVICE, featureFlags: deviceOnboardingUnseededFlags() });

  test(
    "New seed - no Ledger Sync offer and no Recover",
    { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
    async ({ app, mockDevice, mockServer }) => {
      await app.deviceOnboardingFunnel.startFromFreshInstall(mockDevice.modelId);
      await app.deviceOnboardingFunnel.continueFromIntro();
      await app.deviceOnboardingFunnel.expectSetup();
      await app.deviceOnboardingFunnel.startSetup();

      await mockServer.moveToOnboardingStep("pin");
      await mockServer.moveToOnboardingStep("setupChoice");
      await mockServer.moveToOnboardingStep("newDevice");
      await mockServer.moveToOnboardingStep("ready", true);

      await app.deviceOnboardingFunnel.exploreNow();
      await app.portfolio.expectPortfolioEmptyState();
    },
  );
});

test.describe("Device onboarding funnel - unseeded device, counterfeit warning", () => {
  test.use({
    ...UNSEEDED_DEVICE,
    featureFlags: deviceOnboardingUnseededFlags({ counterfeitWarning: true }),
  });

  test(
    "Counterfeit warning - acknowledged",
    { tag: COUNTERFEIT_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
    async ({ app, mockDevice, mockServer }) => {
      await app.deviceOnboardingFunnel.startFromFreshInstall(mockDevice.modelId);
      await app.deviceOnboardingFunnel.continueFromIntro();
      await app.deviceOnboardingFunnel.expectCounterfeitWarning();
      await app.deviceOnboardingFunnel.acknowledgeCounterfeitWarning();
      await app.deviceOnboardingFunnel.expectSetup();
      await app.deviceOnboardingFunnel.startSetup();

      await mockServer.moveToOnboardingStep("newDevice");
      await mockServer.moveToOnboardingStep("ready", true);

      await app.deviceOnboardingFunnel.exploreNow();
      await app.portfolio.expectPortfolioEmptyState();
    },
  );
});

test.describe("Device onboarding funnel - unseeded device, Recover pitch", () => {
  test.use({
    ...UNSEEDED_DEVICE,
    featureFlags: deviceOnboardingUnseededFlags({ recoverPitch: true, recoverDetails: true }),
  });

  test(
    "New seed - skip the Recover pitch",
    { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
    async ({ app, mockDevice, mockServer }) => {
      await app.deviceOnboardingFunnel.startFromFreshInstall(mockDevice.modelId);
      await app.deviceOnboardingFunnel.continueFromIntro();
      await app.deviceOnboardingFunnel.startSetup();

      await mockServer.moveToOnboardingStep("newDevice");
      await mockServer.moveToOnboardingStep("ready", true);

      await app.deviceOnboardingFunnel.expectRecoverPitch();
      await app.deviceOnboardingFunnel.skipRecoverPitch();
      await app.deviceOnboardingFunnel.exploreNow();
      await app.portfolio.expectPortfolioEmptyState();
    },
  );

  test(
    "New seed - remind me later from the Recover detail dialog",
    { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
    async ({ app, mockDevice, mockServer }) => {
      await app.deviceOnboardingFunnel.startFromFreshInstall(mockDevice.modelId);
      await app.deviceOnboardingFunnel.continueFromIntro();
      await app.deviceOnboardingFunnel.startSetup();

      await mockServer.moveToOnboardingStep("newDevice");
      await mockServer.moveToOnboardingStep("ready", true);

      await app.deviceOnboardingFunnel.expectRecoverPitch();
      await app.deviceOnboardingFunnel.openRecoverDetails();
      await app.deviceOnboardingFunnel.remindMeLaterFromRecoverDetails();
      await app.deviceOnboardingFunnel.exploreNow();
      await app.portfolio.expectPortfolioEmptyState();

      await app.postOnboarding.openDialogFromWidget();
      await app.postOnboarding.expectActions();
    },
  );
});

test.describe("Device onboarding funnel - unseeded device, Ledger Sync offer", () => {
  test.use({
    ...UNSEEDED_DEVICE,
    featureFlags: deviceOnboardingUnseededFlags({ offerLedgerSync: true }),
  });

  test(
    "New seed - skip the Ledger Sync offer",
    { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
    async ({ app, mockDevice, mockServer }) => {
      await app.deviceOnboardingFunnel.startFromFreshInstall(mockDevice.modelId);
      await app.deviceOnboardingFunnel.continueFromIntro();
      await app.deviceOnboardingFunnel.startSetup();

      await mockServer.moveToOnboardingStep("newDevice");
      await mockServer.moveToOnboardingStep("ready", true);

      await app.deviceOnboardingFunnel.expectLedgerSyncOffer();
      await app.deviceOnboardingFunnel.skipLedgerSyncOffer();
      await app.deviceOnboardingFunnel.confirmSkipLedgerSync();
      await app.deviceOnboardingFunnel.exploreNow();
      await app.portfolio.expectPortfolioEmptyState();
    },
  );
});

test.describe("Device onboarding funnel - unseeded device, restore", () => {
  test.use({ ...UNSEEDED_DEVICE, featureFlags: deviceOnboardingUnseededFlags() });

  test(
    "Restore - with a Secret Recovery Phrase",
    { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
    async ({ app, mockDevice, mockServer }) => {
      await app.deviceOnboardingFunnel.startFromFreshInstall(mockDevice.modelId);
      await app.deviceOnboardingFunnel.continueFromIntro();
      await app.deviceOnboardingFunnel.startSetup();

      await mockServer.moveToOnboardingStep("setupChoiceRestore");
      await mockServer.moveToOnboardingStep("restoreSeed");
      await mockServer.moveToOnboardingStep("ready", true);

      await app.deviceOnboardingFunnel.exploreNow();
      await app.portfolio.expectPortfolioEmptyState();
    },
  );
});

test.describe("Device onboarding funnel - unseeded device, quit", () => {
  test.use({ ...UNSEEDED_DEVICE, featureFlags: deviceOnboardingUnseededFlags() });

  test(
    "Quit on the intro - Continue setup stays, Leave without saving goes home",
    { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
    async ({ app, mockDevice }) => {
      await app.deviceOnboardingFunnel.startFromFreshInstall(mockDevice.modelId);

      await app.deviceOnboardingFunnel.closeIntro();
      await app.deviceOnboardingFunnel.expectQuitConfirmation("Introduction");
      await app.deviceOnboardingFunnel.continueFromQuitConfirmation();
      await app.deviceOnboardingFunnel.expectIntro();

      await app.deviceOnboardingFunnel.closeIntro();
      await app.deviceOnboardingFunnel.leaveFromQuitConfirmation();
      await app.portfolio.expectPortfolioEmptyState();
    },
  );
});
