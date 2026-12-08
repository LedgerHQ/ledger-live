import { test } from "tests/fixtures/common";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { DEVICE_TAGS } from "tests/utils/tagsUtils";
import { FF_ANALYTICS_OPT_IN_SCREEN_V2 } from "tests/utils/featureFlagUtils";
import { FRESH_INSTALL_SETTINGS } from "tests/utils/userdata";

test.describe("User declines analytics after installation", () => {
  test.use({
    teamOwner: Team.ENGAGEMENT,
    freshInstall: true,
    settings: FRESH_INSTALL_SETTINGS,
    featureFlags: FF_ANALYTICS_OPT_IN_SCREEN_V2,
    env: { SEGMENT_TEST: "true" },
  });

  test(
    "Refusing all lands on an empty Wallet and sends no tracked event with a user id",
    { tag: ["@onboarding", ...DEVICE_TAGS] },
    async ({ app }) => {
      await app.onboarding.waitForLaunch();
      await app.onboarding.getStarted();
      await app.segment.recordTrackedEvents();
      await app.onboarding.refuseAnalytics();

      await app.portfolio.expectNoDeviceWalletHome();

      await app.mainNavigation.openSettings();
      await app.settings.expectSettingsPageVisible();
      await app.mainNavigation.openTargetFromMainNavigation("home");
      await app.portfolio.expectNoDeviceWalletHome();

      await app.segment.expectNoEventTrackedWithUserId();
    },
  );
});
