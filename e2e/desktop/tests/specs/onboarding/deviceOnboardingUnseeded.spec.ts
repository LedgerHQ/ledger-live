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
  osUpToDate: true,
};

test.describe("Device onboarding funnel - unseeded device", () => {
  test.use(UNSEEDED_DEVICE);

  test.describe("new seed", () => {
    test.use({ featureFlags: deviceOnboardingUnseededFlags() });

    test(
      "New seed - no Ledger Sync offer and no Recover",
      { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
      async ({ app, mockServer }) => {
        await app.deviceOnboardingFunnel.startFromFreshInstall();
        await app.deviceOnboardingFunnel.continueFromIntro();
        await app.deviceOnboardingFunnel.expectSetup();

        await app.deviceOnboardingFunnel.setUpAsNewSeed(mockServer);

        await app.deviceOnboardingFunnel.exploreNow();
        await app.portfolio.expectPortfolioEmptyState();
      },
    );
  });

  test.describe("counterfeit warning", () => {
    test.use({
      featureFlags: deviceOnboardingUnseededFlags({ counterfeitWarning: true }),
    });

    test(
      "Counterfeit warning - acknowledged",
      { tag: COUNTERFEIT_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
      async ({ app, mockServer }) => {
        await app.deviceOnboardingFunnel.startFromFreshInstall();
        await app.deviceOnboardingFunnel.continueFromIntro();
        await app.deviceOnboardingFunnel.expectCounterfeitWarning();
        await app.deviceOnboardingFunnel.acknowledgeCounterfeitWarning();
        await app.deviceOnboardingFunnel.expectSetup();

        await app.deviceOnboardingFunnel.setUpAsNewSeed(mockServer);

        await app.deviceOnboardingFunnel.exploreNow();
        await app.portfolio.expectPortfolioEmptyState();
      },
    );
  });

  test.describe("Recover pitch", () => {
    test.use({
      featureFlags: deviceOnboardingUnseededFlags({ recoverPitch: true, recoverDetails: true }),
    });

    test(
      "New seed - skip the Recover pitch",
      { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
      async ({ app, mockServer }) => {
        await app.deviceOnboardingFunnel.startFromFreshInstall();
        await app.deviceOnboardingFunnel.continueFromIntro();

        await app.deviceOnboardingFunnel.setUpAsNewSeed(mockServer);

        await app.deviceOnboardingFunnel.expectRecoverPitch();
        await app.deviceOnboardingFunnel.skipRecoverPitch();
        await app.deviceOnboardingFunnel.exploreNow();
        await app.portfolio.expectPortfolioEmptyState();

        await app.postOnboarding.openDialogFromWidget();
        await app.postOnboarding.expectActionCompleted("deviceOnboarded");
        await app.postOnboarding.expectActionNotListed("recover");
      },
    );

    test(
      "New seed - remind me later from the Recover detail dialog",
      { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
      async ({ app, mockServer }) => {
        await app.deviceOnboardingFunnel.startFromFreshInstall();
        await app.deviceOnboardingFunnel.continueFromIntro();

        await app.deviceOnboardingFunnel.setUpAsNewSeed(mockServer);

        await app.deviceOnboardingFunnel.expectRecoverPitch();
        await app.deviceOnboardingFunnel.openRecoverDetails();
        await app.deviceOnboardingFunnel.remindMeLaterFromRecoverDetails();
        await app.deviceOnboardingFunnel.exploreNow();
        await app.portfolio.expectPortfolioEmptyState();

        await app.postOnboarding.openDialogFromWidget();
        await app.postOnboarding.expectActionNotCompleted("recover");
      },
    );
  });

  test.describe("Ledger Sync offer", () => {
    test.use({
      featureFlags: deviceOnboardingUnseededFlags({ offerLedgerSync: true }),
    });

    test(
      "New seed - skip the Ledger Sync offer",
      { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
      async ({ app, mockServer }) => {
        await app.deviceOnboardingFunnel.startFromFreshInstall();
        await app.deviceOnboardingFunnel.continueFromIntro();

        await app.deviceOnboardingFunnel.setUpAsNewSeed(mockServer);

        await app.deviceOnboardingFunnel.expectLedgerSyncOffer();
        await app.deviceOnboardingFunnel.skipLedgerSyncOffer();
        await app.deviceOnboardingFunnel.confirmSkipLedgerSync();
        await app.deviceOnboardingFunnel.exploreNow();
        await app.portfolio.expectPortfolioEmptyState();
      },
    );

    test(
      "New seed - close the Ledger Sync offer",
      { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
      async ({ app, mockServer }) => {
        await app.deviceOnboardingFunnel.startFromFreshInstall();
        await app.deviceOnboardingFunnel.continueFromIntro();
        await app.deviceOnboardingFunnel.setUpAsNewSeed(mockServer);

        await app.deviceOnboardingFunnel.expectLedgerSyncOffer();
        await app.deviceOnboardingFunnel.closeLedgerSyncOffer();
        await app.deviceOnboardingFunnel.exploreNow();
        await app.portfolio.expectPortfolioEmptyState();
      },
    );
  });

  test.describe("restore", () => {
    test.use({ featureFlags: deviceOnboardingUnseededFlags() });

    test(
      "Restore - with a Secret Recovery Phrase",
      { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
      async ({ app, mockServer }) => {
        await app.deviceOnboardingFunnel.startFromFreshInstall();
        await app.deviceOnboardingFunnel.continueFromIntro();

        await app.deviceOnboardingFunnel.restoreFromSeed(mockServer);

        await app.deviceOnboardingFunnel.exploreNow();
        await app.portfolio.expectPortfolioEmptyState();
      },
    );
  });

  test.describe("Recover restore", () => {
    test.use({
      featureFlags: deviceOnboardingUnseededFlags({ recoverPitch: true }),
    });

    test(
      "Restore - close the Recover restore screen, then use the words",
      { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
      async ({ app, mockServer }) => {
        await app.deviceOnboardingFunnel.startFromFreshInstall();
        await app.deviceOnboardingFunnel.continueFromIntro();
        await app.deviceOnboardingFunnel.restoreFromSeedAfterClosingRecover(mockServer);

        await app.deviceOnboardingFunnel.exploreNow();
        await app.portfolio.expectPortfolioEmptyState();
      },
    );
  });

  test.describe("quit", () => {
    test.use({ featureFlags: deviceOnboardingUnseededFlags() });

    test(
      "Quit on the intro - Continue setup stays, Leave without saving returns to Welcome",
      { tag: FUNNEL_TAGS, annotation: { type: "TMS", description: TMS_TO_ASSIGN } },
      async ({ app }) => {
        await app.deviceOnboardingFunnel.startFromFreshInstall();

        await app.deviceOnboardingFunnel.closeIntro();
        await app.deviceOnboardingQa.expectQuitConfirmation("Introduction");
        await app.deviceOnboardingQa.continueFromQuitConfirmation();
        await app.deviceOnboardingFunnel.expectIntro();

        await app.deviceOnboardingFunnel.closeIntro();
        await app.deviceOnboardingQa.leaveFromQuitConfirmation();
        await app.onboarding.waitForLaunch();
      },
    );
  });
});
