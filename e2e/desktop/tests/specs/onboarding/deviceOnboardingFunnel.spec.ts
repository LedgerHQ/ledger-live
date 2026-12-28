import test from "tests/fixtures/mockServerDevice";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { deviceTagsWithoutLNS } from "tests/utils/tagsUtils";
import { deviceOnboardingFunnelFlags, FF_DEVICE_ONBOARDING } from "tests/utils/featureFlagUtils";
import { NO_LAST_SEEN_DEVICE_SETTINGS } from "tests/utils/userdata";

const FUNNEL_TAGS = ["@onboarding", ...deviceTagsWithoutLNS()];

// The Developer settings route, which holds the QA screen, exists only in developer mode.
const DEVELOPER_MODE_SETTINGS = {
  shareAnalytics: false,
  hasSeenAnalyticsOptInPrompt: true,
  developerMode: true,
};

test.describe("Device onboarding funnel - seeded device", () => {
  test.use({
    teamOwner: Team.ENGAGEMENT,
    settings: DEVELOPER_MODE_SETTINGS,
    featureFlags: deviceOnboardingFunnelFlags(),
    mockDeviceParams: { onboarded: true },
  });

  test(
    "Quit confirmation - Leave goes back to the QA screen",
    {
      tag: FUNNEL_TAGS,
      annotation: { type: "TMS", description: "B2CQA-7338" },
    },
    async ({ app }) => {
      await app.deviceOnboardingQa.open();
      await app.deviceOnboardingQa.connect();
      await app.deviceOnboardingQa.expectChecksReady();

      await app.deviceOnboardingQa.closeFunnel();
      await app.deviceOnboardingQa.expectQuitConfirmation();
      await app.deviceOnboardingQa.leaveFromQuitConfirmation();

      await app.deviceOnboardingQa.expectExitedWith("userQuit");
    },
  );

  test(
    "Quit confirmation - Continue setup stays on the genuine check",
    {
      tag: FUNNEL_TAGS,
      annotation: { type: "TMS", description: "B2CQA-7339" },
    },
    async ({ app }) => {
      await app.deviceOnboardingQa.open();
      await app.deviceOnboardingQa.connect();
      await app.deviceOnboardingQa.expectChecksReady();

      await app.deviceOnboardingQa.closeFunnel();
      await app.deviceOnboardingQa.expectQuitConfirmation();
      await app.deviceOnboardingQa.continueFromQuitConfirmation();

      await app.deviceOnboardingQa.expectChecksReady();
    },
  );
});

test.describe("Device onboarding funnel - seeded device, OS update offered", () => {
  test.use({
    teamOwner: Team.ENGAGEMENT,
    settings: DEVELOPER_MODE_SETTINGS,
    featureFlags: deviceOnboardingFunnelFlags(),
    mockDeviceParams: { onboarded: true },
    osUpdateAvailable: true,
  });

  test(
    "OS update offer - Update opens the firmware update drawer",
    {
      tag: FUNNEL_TAGS,
      annotation: { type: "TMS", description: "B2CQA-7340" },
    },
    async ({ app }) => {
      await app.deviceOnboardingQa.open();
      await app.deviceOnboardingQa.connect();
      await app.deviceOnboardingQa.expectChecksReady();

      await app.deviceOnboardingQa.startChecks();
      await app.deviceOnboardingQa.expectUpdateOffer();
      await app.deviceOnboardingQa.acceptUpdateOffer();

      await app.deviceOnboardingQa.expectFirmwareUpdateDrawer();
    },
  );

  test(
    "OS update offer - Skip completes the genuine check",
    {
      tag: FUNNEL_TAGS,
      annotation: { type: "TMS", description: "B2CQA-7341" },
    },
    async ({ app }) => {
      await app.deviceOnboardingQa.open();
      await app.deviceOnboardingQa.connect();
      await app.deviceOnboardingQa.expectChecksReady();

      await app.deviceOnboardingQa.startChecks();
      await app.deviceOnboardingQa.expectUpdateOffer();
      await app.deviceOnboardingQa.dismissUpdateOffer();
      await app.deviceOnboardingQa.expectUpdateChoices();
      await app.deviceOnboardingQa.skipUpdate();

      await app.deviceOnboardingQa.expectChecksSucceeded();
    },
  );
});

test.describe("Device onboarding funnel - seeded device, exits applied", () => {
  test.use({
    teamOwner: Team.ENGAGEMENT,
    settings: { ...DEVELOPER_MODE_SETTINGS, ...NO_LAST_SEEN_DEVICE_SETTINGS },
    featureFlags: {
      ...FF_DEVICE_ONBOARDING,
      protectServicesDesktop: { enabled: false },
      ...deviceOnboardingFunnelFlags({ offerLedgerSync: false }),
    },
    mockDeviceParams: { onboarded: true },
    osUpToDate: true,
  });

  test(
    "Quit confirmation - Leave keeps the user read-only",
    {
      tag: FUNNEL_TAGS,
      annotation: { type: "TMS", description: "B2CQA-7338" },
    },
    async ({ app }) => {
      await app.deviceOnboardingQa.open();
      await app.deviceOnboardingQa.enableApplyExits();
      await app.deviceOnboardingQa.connect();
      await app.deviceOnboardingQa.expectChecksReady();

      await app.deviceOnboardingQa.closeFunnel();
      await app.deviceOnboardingQa.expectQuitConfirmation();
      await app.deviceOnboardingQa.leaveFromQuitConfirmation();

      await app.portfolio.expectNoDeviceWalletHome();
    },
  );

  test(
    "Funnel exit - completes the onboarding after the checks when the offer is off",
    {
      tag: FUNNEL_TAGS,
      annotation: { type: "TMS", description: "B2CQA-7342" },
    },
    async ({ app, mockDevice }) => {
      await app.deviceOnboardingQa.open();
      await app.deviceOnboardingQa.enableApplyExits();
      await app.deviceOnboardingQa.connect();
      await app.deviceOnboardingQa.expectChecksReady();

      await app.deviceOnboardingQa.startChecks();
      await app.deviceOnboardingQa.expectChecksSucceeded();
      await app.deviceOnboardingQa.continueAfterChecks();

      await app.portfolio.expectPortfolioEmptyState();
      await app.postOnboarding.expectFinishOnboardingEntry(mockDevice.modelId);
    },
  );

  test(
    "Funnel exit - closing after the genuine check completes the onboarding",
    {
      tag: FUNNEL_TAGS,
      annotation: { type: "TMS", description: "B2CQA-7343" },
    },
    async ({ app, mockDevice }) => {
      await app.deviceOnboardingQa.open();
      await app.deviceOnboardingQa.enableApplyExits();
      await app.deviceOnboardingQa.connect();
      await app.deviceOnboardingQa.expectChecksReady();

      await app.deviceOnboardingQa.startChecks();
      await app.deviceOnboardingQa.expectChecksSucceeded();
      await app.deviceOnboardingQa.closeFunnel();

      await app.portfolio.expectPortfolioEmptyState();
      await app.postOnboarding.expectFinishOnboardingEntry(mockDevice.modelId);
    },
  );
});

test.describe("Device onboarding funnel - unseeded device", () => {
  test.use({
    teamOwner: Team.ENGAGEMENT,
    settings: DEVELOPER_MODE_SETTINGS,
    featureFlags: deviceOnboardingFunnelFlags({ connectUnseededDevice: false }),
    mockDeviceParams: { onboarded: false },
  });

  test(
    "Unseeded device - leaves the funnel for the legacy onboarding",
    {
      tag: FUNNEL_TAGS,
      annotation: { type: "TMS", description: "B2CQA-7344" },
    },
    async ({ app }) => {
      await app.deviceOnboardingQa.open();
      await app.deviceOnboardingQa.connect();

      await app.deviceOnboardingQa.expectExitedWith("legacyFallback");
    },
  );

  test(
    "Unseeded device - opens the legacy onboarding when the exit is applied",
    {
      tag: FUNNEL_TAGS,
      annotation: { type: "TMS", description: "B2CQA-7344" },
    },
    async ({ app, mockDevice }) => {
      await app.deviceOnboardingQa.open();
      await app.deviceOnboardingQa.enableApplyExits();
      await app.deviceOnboardingQa.connect();

      await app.onboarding.expectLegacyOnboardingEntry(mockDevice.modelId);
    },
  );
});
