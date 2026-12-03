import test from "tests/fixtures/mockServerDevice";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { deviceWithButtonTags } from "tests/utils/tagsUtils";
import { ONBOARDING_STEP } from "@ledgerhq/live-e2e-shared/mockServer/onboardingFlags";
import { FF_DEVICE_ONBOARDING } from "tests/utils/featureFlagUtils";
import { FRESH_INSTALL_SETTINGS } from "tests/utils/userdata";

test.describe(`Onboarding a new Nano (mock server)`, () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    featureFlags: {
      ...FF_DEVICE_ONBOARDING,
      lwdOnboardingCounterfeitWarning: { enabled: true },
    },
    freshInstall: true,
    settings: FRESH_INSTALL_SETTINGS,
    mockDeviceParams: { onboarded: false },
  });

  test(
    `Factory Nano is set up as a new device`,
    {
      tag: ["@onboarding", ...deviceWithButtonTags()],
      annotation: { type: "TMS", description: "B2CQA-725, B2CQA-1305" },
    },
    async ({ app, mockDevice, mockServer }) => {
      await app.onboarding.waitForLaunch();
      await app.onboarding.getStarted();
      await app.onboarding.acceptAnalytics();
      await app.portfolio.checkConnectButtonVisibility();

      await app.portfolio.startConnectDeviceFlow();
      await app.onboarding.expectDeviceSelectionScreen();

      await app.onboarding.selectDevice(mockDevice.modelId);
      await app.onboarding.expectUseCaseScreen();

      await app.onboarding.setUpNewDevice();
      await app.onboarding.continuePastCounterfeitWarning();
      await app.onboarding.completePedagogy();
      await app.onboarding.completeTutorialSteps();
      await app.onboarding.completeQuiz();
      await app.onboarding.continueTutorial("quiz-success");

      await mockServer.pinOnboardingStep({ step: ONBOARDING_STEP.ready, onboarded: true });
      await app.onboarding.runGenuineCheck();
      await app.onboarding.continueTutorial("genuine-check");

      await app.onboarding.continueTutorialSecondary("enable-sync"); // skip Ledger Sync
      await app.onboarding.continueTutorialSecondary("secure-your-crypto"); // skip funding
      await app.onboarding.continueTutorial("welcome-to-wallet-without-funds");

      await app.portfolio.expectPortfolioEmptyState();
      await app.postOnboarding.expectDialogHidden();
      await app.postOnboarding.openDialogFromWidget();
      await app.postOnboarding.expectActions(mockDevice.modelId);
    },
  );
});
