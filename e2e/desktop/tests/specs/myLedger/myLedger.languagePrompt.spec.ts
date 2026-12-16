import test from "tests/fixtures/mockServerDevice";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { isNewSettingsEnabled } from "tests/utils/featureFlagUtils";
import { openSettingsWithDeviceLanguages } from "tests/utils/newSettingsUtils";
import { deviceTagsWithoutLNS } from "tests/utils/tagsUtils";

const TARGET_LANGUAGE = "german";
const TARGET_LABEL = "Deutsch";

// The prompt opens on a language change in Settings, not for a language set at launch.
test.describe("My Ledger — device language prompt", () => {
  test.use({
    teamOwner: Team.MY_LEDGER_ONBOARDING,
  });

  test(
    "User changes the device language after changing the Ledger Wallet language",
    {
      tag: ["@myLedger", ...deviceTagsWithoutLNS()],
      annotation: { type: "TMS", description: "B2CQA-1024" },
    },
    async ({ app, mockServer }) => {
      // The prompt reads the last seen device, which the userdata pins to firmware 1.0.2
      // and My Ledger refreshes from the mock device.
      await app.mainNavigation.openMyLedger();
      await app.myLedger.waitForDashboard();

      if (await isNewSettingsEnabled(app.getPage())) {
        await openSettingsWithDeviceLanguages(app);
      } else {
        await app.mainNavigation.openSettings();
        await app.settings.expectDeviceLanguagesLoaded();
      }
      await app.settings.changeLanguage(TARGET_LABEL);
      await app.settings.expectLanguageSelected(TARGET_LABEL);

      await app.myLedger.installDeviceLanguage();

      await mockServer.expectDeviceLanguage(TARGET_LANGUAGE);
    },
  );
});
