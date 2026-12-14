import { Account, TokenAccount } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { FEATURE_FLAGS_DEFAULTS } from "@shared/feature-flags";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import type { TestMetaOptions } from "@e2e/models/testOptions";
import { FF_NEW_SETTINGS_ENABLED, isNewSettingsPreset } from "@e2e/utils/featureFlagUtils";

const FEEDBACK_URL = "https://example.com/feedback";
const ratingsPromptParams = FEATURE_FLAGS_DEFAULTS.ratingsPrompt.params;
const hiddenToken = TokenAccount.ETH_USDT_1.currency;

const describeNewSettings = isNewSettingsPreset() ? describe : describe.skip;

export function runNewSettingsGeneralTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;

  setTeamOwner(Team.WALLET_XP);
  describeNewSettings("New Settings - General", () => {
    beforeAll(async () => {
      await app.init({
        userdata: "speculos-x-other-account",
        settings: { theme: "dark" },
        featureFlags: {
          ...FF_NEW_SETTINGS_ENABLED,
          llmWalletSync: { enabled: true },
        },
      });
      await app.mainNavigation.waitForWallet40Ready();
    });

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it("Change the General settings", async () => {
      await app.portfolio.expectTotalBalanceCounterValue("$");
      const balanceBefore = await app.portfolio.readTotalBalanceNumericValue();

      await app.mainNavigation.navigateToSettings();
      await app.newSettings.expectSettingsHomeDisplayed();
      await app.newSettings.goToSection("general");
      await app.newSettings.expectLedgerSyncRow();
      await app.newSettings.expectGeneralOption("theme", "Dark");

      await app.newSettings.selectGeneralOption("theme", "Light");
      await app.newSettings.expectGeneralOption("theme", "Light");

      await app.newSettings.selectGeneralOption("dateFormat", "DD/MM/YYYY");
      await app.newSettings.expectGeneralOption("dateFormat", "DD/MM/YYYY");

      await app.newSettings.searchAndSelectGeneralOption({
        row: "currency",
        query: "eur",
        optionLabel: "Euro",
      });
      await app.newSettings.expectGeneralOption("currency", "EUR");

      await app.newSettings.leaveSettings();
      await app.myWallet.tapHeaderBack();
      await app.portfolio.expectTotalBalanceCounterValue("€");
      await app.portfolio.expectTotalBalanceNumericDifferentFrom(balanceBefore);

      await app.mainNavigation.navigateToSettings();
      await app.newSettings.goToSection("general");
      await app.newSettings.searchAndSelectGeneralOption({
        row: "language",
        query: "fran",
        optionLabel: "Français",
      });
      await app.newSettings.expectGeneralOption("language", "Français");
    });
  });
}

export function runNewSettingsAssetPrivacyAboutTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;

  setTeamOwner(Team.WALLET_XP);
  describeNewSettings("New Settings - Asset management, Privacy and About", () => {
    beforeAll(async () => {
      await app.init({
        userdata: "speculos-x-other-account",
        settings: {
          blacklistedTokenIds: [hiddenToken.id],
          analyticsEnabled: true,
          personalizedRecommendationsEnabled: true,
        },
        featureFlags: {
          ...FF_NEW_SETTINGS_ENABLED,
          ratingsPrompt: { enabled: false },
        },
      });
      await app.mainNavigation.waitForWallet40Ready();
    });

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it("Asset management, Privacy and About show their elements", async () => {
      await app.mainNavigation.navigateToSettings();
      await app.newSettings.goToSection("assetManagement");
      await app.newSettings.expectAssetManagementRowsAndHiddenAssets(hiddenToken.id);
      await app.newSettings.closeHiddenAssets();
      await app.newSettings.expectSectionDisplayed("assetManagement");
      await app.newSettings.goBack();

      await app.newSettings.goToSection("privacy");
      const privacyFailures = await app.newSettings.expectPrivacyElementsSoft();
      await app.newSettings.goBack();

      await app.newSettings.goToSection("about");
      const aboutFailures = await app.newSettings.expectAboutElementsSoft();

      jestExpect([...privacyFailures, ...aboutFailures]).toEqual([]);
      await app.newSettings.expectAboutFeedbackRow("hidden");
    });
  });
}

export function runNewSettingsAboutFeedbackTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;

  setTeamOwner(Team.WALLET_XP);
  describeNewSettings("New Settings - About with ratingsPrompt on", () => {
    beforeAll(async () => {
      await app.init({
        featureFlags: {
          ...FF_NEW_SETTINGS_ENABLED,
          ratingsPrompt: {
            enabled: true,
            params: ratingsPromptParams && { ...ratingsPromptParams, typeform_url: FEEDBACK_URL },
          },
        },
      });
      await app.mainNavigation.waitForWallet40Ready();
    });

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it("About shows the feedback row", async () => {
      await app.mainNavigation.navigateToSettings();

      await app.newSettings.goToSection("about");
      await app.newSettings.expectAboutFeedbackRow("visible");
    });
  });
}

export type SecurityAndHelpTestOptions = {
  securityTmsLinks: string[];
  helpTmsLinks: string[];
  tags: string[];
};

export function runNewSettingsSecurityAndHelpTest(options: SecurityAndHelpTestOptions) {
  const { securityTmsLinks, helpTmsLinks, tags } = options;
  const account = Account.BTC_NATIVE_SEGWIT_1;

  setTeamOwner(Team.WALLET_XP);
  describeNewSettings("New Settings - Security and Help", () => {
    beforeAll(async () => {
      await app.init({
        cliCommands: [liveDataCommand(account)],
        speculosApp: account.currency.speculosApp,
        speculosForSetupOnly: true,
        featureFlags: FF_NEW_SETTINGS_ENABLED,
      });
      await app.mainNavigation.waitForWallet40Ready();
    });

    securityTmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it("Security hides the balance", async () => {
      await app.portfolio.expectTotalBalanceNotHidden();

      await app.mainNavigation.navigateToSettings();
      await app.newSettings.goToSection("security");
      await app.newSettings.expectSectionRows("security");
      await app.newSettings.expectPasswordToggleValue("OFF");
      await app.newSettings.expectMevLearnMoreLinkVisible();

      await app.newSettings.turnOnHideBalance();
      await app.newSettings.leaveSettings();
      await app.myWallet.tapHeaderBack();
      await app.portfolio.expectTotalBalanceHidden();
    });

    // Runs after the Security test, from the My Wallet screen it leaves behind.
    helpTmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it("Help runs every resource from My Wallet", async () => {
      await app.mainNavigation.openMyWallet();
      await app.myWallet.tapHelp();
      const helpFailures = await app.newSettings.expectHelpRowsSoft();

      await app.newSettings.tapHelpRow("saveLogs");
      await app.settingsHelp.verifyLogsAreExported();

      await app.newSettings.tapHelpRow("clearCache");
      await app.newSettings.expectHelpConfirmVisible();
      await app.newSettings.confirmHelpAction();
      await app.mainNavigation.waitForWallet40Ready();

      await app.portfolio.openCryptoAddresses();
      const countAfterClearingCache = await app.portfolio.countAccounts();
      app.portfolio.expectAtLeastOneAccount(countAfterClearingCache);

      jestExpect(helpFailures).toEqual([]);
    });
  });
}
