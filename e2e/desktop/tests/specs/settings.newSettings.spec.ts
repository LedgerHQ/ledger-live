import { writeFile } from "fs/promises";
import * as path from "path";
import { test } from "tests/fixtures/common";
import mockServerTest from "tests/fixtures/mockServerDevice";
import { Account, TokenAccount } from "@ledgerhq/live-e2e-shared/enum/Account";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { FEATURE_FLAGS_DEFAULTS } from "@shared/feature-flags";
import { FF_NEW_SETTINGS_ENABLED, isNewSettingsFlagEnabled } from "tests/utils/featureFlagUtils";
import { newSettingsLabels, openSettingsWithDeviceLanguages } from "tests/utils/newSettingsUtils";
import { DEVICE_TAGS, deviceTagsWithoutLNS } from "tests/utils/tagsUtils";
import { waitForIdentitiesInAppJson } from "tests/utils/userdata";

const FEEDBACK_URL = "https://example.com/feedback";
const ratingsPromptParams = FEATURE_FLAGS_DEFAULTS.ratingsPrompt.params;
const PLAYWRIGHT_APP_VERSION = "0.0.0";
const US_BALANCE_FORMAT = /(?:^|[^\d.,])(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}(?![\d.,])/;
const GERMAN_BALANCE_FORMAT = /(?:^|[^\d.,])(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}(?![\d.,])/;
const hiddenToken = TokenAccount.ETH_USDT_1.currency;

const NEW_SETTINGS_SKIP_REASON = "Requires newSettings feature flag";
const isNewSettingsEnabled = isNewSettingsFlagEnabled();

test.describe("New Settings", () => {
  test.skip(!isNewSettingsEnabled, NEW_SETTINGS_SKIP_REASON);

  mockServerTest.describe("General", () => {
    mockServerTest.use({
      teamOwner: Team.WALLET_XP,
      userdata: "speculos-x-other-account",
      settings: { theme: "dark" },
      theme: "dark",
      lang: "en-US",
    });

    mockServerTest(
      "Change the General settings",
      {
        tag: deviceTagsWithoutLNS(),
        annotation: { type: "TMS", description: "B2CQA-7067" },
      },
      async ({ app }) => {
        await app.portfolio.expectBalanceVisibility();
        await app.settings.expectAppColorScheme("dark");
        await app.portfolio.expectTotalBalanceCounterValue("$");
        await app.portfolio.expectTotalBalanceToMatch(US_BALANCE_FORMAT);
        const balanceBefore = await app.portfolio.readTotalBalance();

        await app.mainNavigation.openMyLedger();
        await app.myLedger.waitForDashboard();

        await app.mainNavigation.openSettings();
        await app.newSettings.expectLedgerSyncRow();
        await app.newSettings.expectGeneralOption("theme", "Dark");
        await app.newSettings.selectGeneralOption("theme", "Light");
        await app.newSettings.expectGeneralOption("theme", "Light");
        await app.settings.expectAppColorScheme("light");
        await app.newSettings.searchAndSelectGeneralOption({
          row: "region",
          query: "germ",
          optionLabel: "Germany",
        });
        await app.newSettings.expectGeneralOption("region", "Germany");
        await app.newSettings.searchAndSelectGeneralOption({
          row: "currency",
          query: "eur",
          optionLabel: "Euro",
        });
        await app.newSettings.expectGeneralOption("currency", "EUR");

        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.settings.expectAppColorScheme("light");
        await app.portfolio.expectTotalBalanceCounterValue("€");
        await app.portfolio.expectTotalBalanceDifferentFrom(balanceBefore);
        await app.portfolio.expectTotalBalanceToMatch(GERMAN_BALANCE_FORMAT);

        await openSettingsWithDeviceLanguages(app);
        await app.newSettings.searchAndSelectGeneralOption({
          row: "language",
          query: "fran",
          optionLabel: "Français",
        });
        await app.newSettings.expectDeviceLanguageDrawer();
        await app.drawer.closeDrawer();
        await app.newSettings.expectGeneralOption("language", "Français");
        await app.newSettings.expectSettingsTitle(newSettingsLabels("fr").title);
      },
    );
  });

  test.describe("Asset management, Privacy and About", () => {
    test.use({
      teamOwner: Team.WALLET_XP,
      userdata: "erc20-0-balance",
      settings: {
        blacklistedTokenIds: [hiddenToken.id],
        shareAnalytics: true,
        sharePersonalizedRecommandations: true,
      },
      featureFlags: {
        ...FF_NEW_SETTINGS_ENABLED,
        lldAnalyticsOptInPrompt: { enabled: true },
        ratingsPrompt: { enabled: false },
      },
    });

    test(
      "Asset management, Privacy and About show their elements",
      {
        tag: [...DEVICE_TAGS],
        annotation: [
          { type: "TMS", description: "B2CQA-7068" },
          { type: "TMS", description: "B2CQA-7070" },
          { type: "TMS", description: "B2CQA-7077" },
        ],
      },
      async ({ app }) => {
        await app.mainNavigation.openSettings();
        await app.newSettings.goToSection("assetManagement");
        await app.newSettings.expectAssetManagementRowsAndHiddenAssets(hiddenToken.id);
        await app.newSettings.closeHiddenAssets();
        await app.newSettings.expectSectionDisplayed("assetManagement");

        await app.newSettings.goToSection("privacy");
        await app.newSettings.expectPrivacyElements();
        await app.newSettings.expectPrivacyTogglesOn();
        await app.newSettings.expectExternalLink("privacyPolicy", "privacy-policy");

        await app.newSettings.goToSection("about");
        await app.newSettings.expectAboutElements();
        await app.newSettings.expectAboutVersion(PLAYWRIGHT_APP_VERSION);
        await app.newSettings.expectAboutFeedbackRow("hidden");
        await app.newSettings.expectExternalLink("terms", "terms-of-use");
        await app.newSettings.expectExternalLink("x", "twitter.com/Ledger");
        await app.newSettings.expectExternalLink("instagram", "instagram.com/ledger");
        await app.newSettings.expectExternalLink("github", "github.com/LedgerHQ/ledger-live");
      },
    );
  });

  test.describe("About with ratingsPrompt on", () => {
    test.use({
      teamOwner: Team.WALLET_XP,
      featureFlags: {
        ...FF_NEW_SETTINGS_ENABLED,
        ratingsPrompt: {
          enabled: true,
          params: ratingsPromptParams && { ...ratingsPromptParams, typeform_url: FEEDBACK_URL },
        },
      },
    });

    test(
      "About shows the feedback row and unlocks the developer sections",
      {
        tag: [...DEVICE_TAGS],
        annotation: [
          { type: "TMS", description: "B2CQA-7076" },
          { type: "TMS", description: "B2CQA-7078" },
        ],
      },
      async ({ app }) => {
        await app.mainNavigation.openSettings();
        await app.newSettings.expectSectionTab("developer", "hidden");
        await app.newSettings.expectSectionTab("debug", "hidden");
        await app.newSettings.goToSection("about");
        await app.newSettings.expectAboutFeedbackRow("visible");
        await app.newSettings.unlockDeveloperTools();
        await app.newSettings.expectSectionTab("developer", "visible");
        await app.newSettings.expectSectionTab("debug", "visible");
      },
    );
  });

  test.describe("Security and Help", () => {
    const account = Account.BTC_NATIVE_SEGWIT_1;
    test.use({
      teamOwner: Team.WALLET_XP,
      cliCommands: [liveDataCommand(account)],
      speculosApp: account.currency.speculosApp,
      speculosForSetupOnly: true,
    });

    test(
      "Security hides the balance and Help runs every resource from the profile",
      {
        tag: [...DEVICE_TAGS],
        annotation: [
          { type: "TMS", description: "B2CQA-7069" },
          { type: "TMS", description: "B2CQA-7071" },
        ],
      },
      async ({ app, userdataFile, userdataDestinationPath }) => {
        await app.portfolio.expectBalanceVisibility();
        await app.portfolio.expectTotalBalanceNotHidden();
        await app.portfolio.expectAssetValueNotHidden(account.currency);

        await app.mainNavigation.openSettings();
        await app.newSettings.goToSection("security");
        await app.newSettings.expectSectionRows("security");
        await app.newSettings.expectPasswordOff();
        await app.newSettings.expectPasswordRowsHidden();
        await app.newSettings.expectMevLearnMoreLink("support.ledger.com");

        await app.newSettings.turnOnHideBalance();
        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.portfolio.expectTotalBalanceHidden();
        await app.portfolio.expectAssetValueHidden(account.currency);

        await app.myWallet.openMyWalletPopover();
        await app.myWallet.clickHelpTile();
        await app.newSettings.expectHelpRows();

        await app.newSettings.expectHelpLink("support", "support.ledger.com");
        await app.newSettings.expectHelpLink("academy", "ledger.com/academy");
        await app.newSettings.expectHelpLink("status", "status.ledger.com");

        await app.settings.exportLogsToArtifacts();

        await app.newSettings.expectHelpRowEnabled("viewUserData");

        await app.newSettings.clickHelpRow("clearCache");
        await app.newSettings.confirmHelpAction();
        await app.mainNavigation.openTargetFromMainNavigation("accounts");
        await app.accounts.expectCryptoAccountRowVisible(account.accountName);

        const { userId: userIdBefore } = await waitForIdentitiesInAppJson(userdataFile);
        const staleAppJsonBackup = path.join(userdataDestinationPath, "app.json.123");
        await writeFile(staleAppJsonBackup, "stale");
        await app.myWallet.openMyWalletPopover();
        await app.myWallet.clickHelpTile();
        await app.newSettings.clickHelpRow("resetApp");
        await app.newSettings.confirmHelpAction();
        await app.settingsModal.expectIdentitiesRegenerated({
          userdataFile,
          previousUserId: userIdBefore,
        });
        await app.settingsModal.expectStaleBackupRemoved(staleAppJsonBackup);
      },
    );
  });
});
