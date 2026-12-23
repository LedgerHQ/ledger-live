import { device } from "detox";
import { Step } from "jest-allure2-reporter/api";
import { escapeRegExp, isAndroid } from "@e2e/helpers/commonHelpers";
import {
  byId,
  byIdWithDescendantText,
  byText,
  byTextWithAncestorId,
} from "@e2e/helpers/elements/native";
import { TIMEOUT } from "@e2e/utils/timeouts";

export type NewSettingsSection =
  | "general"
  | "assetManagement"
  | "security"
  | "notifications"
  | "privacy"
  | "about"
  | "developer"
  | "debug";

export type GeneralSelectRow = "theme" | "language" | "dateFormat" | "currency";

export type SearchAndSelectGeneralOptionOptions = Readonly<{
  row: GeneralSelectRow;
  query: string;
  optionLabel: string;
}>;

export type HelpRow = "support" | "academy" | "saveLogs" | "status" | "clearCache";

const SECTION_ROOT_TEST_IDS: Record<NewSettingsSection, string> = {
  general: "settings-general",
  assetManagement: "settings-asset-management",
  security: "settings-security",
  notifications: "settings-notifications",
  privacy: "settings-privacy",
  about: "settings-about",
  developer: "settings-developer",
  debug: "settings-debug",
};

const HOME_SECTIONS: readonly NewSettingsSection[] = [
  "general",
  "assetManagement",
  "security",
  "notifications",
  "privacy",
  "about",
];

const SECTION_ROW_TEST_IDS: Partial<Record<NewSettingsSection, readonly string[]>> = {
  assetManagement: [
    "setting-hideEmptyTokenAccounts",
    "setting-filterTokenOperationsZeroAmount",
    "setting-hiddenTokens",
    "setting-cryptoAssets",
  ],
  security: ["setting-hideBalance", "setting-appLock", "setting-mevProtection"],
};

const PRIVACY_TOGGLE_TEST_IDS = [
  "setting-bugReports",
  "setting-appPerformance",
  "setting-personalizedExperience",
] as const;

const ABOUT_LINK_TEST_IDS = [
  "settings-about-terms",
  "settings-about-x",
  "settings-about-instagram",
  "settings-about-github",
] as const;

const HELP_MOBILE_ROWS: readonly HelpRow[] = [
  "support",
  "academy",
  "saveLogs",
  "status",
  "clearCache",
];

export default class NewSettingsPage {
  private readonly homeScreen = byId("settings-home");
  private readonly sectionRow = (section: NewSettingsSection) => byId(`settings-home-${section}`);
  private readonly sectionRoot = (section: NewSettingsSection) =>
    byId(SECTION_ROOT_TEST_IDS[section]);
  private readonly row = (testId: string) => byId(testId);
  private readonly rowToggle = (testId: string) => byId(`${testId}-toggle`);
  private readonly rowContaining = (testId: string, text: RegExp) =>
    byIdWithDescendantText({ id: testId, text: new RegExp(`.*${text.source}.*`, text.flags) });
  private readonly generalRow = (row: GeneralSelectRow) => byId(`settings-general-${row}`);
  private readonly generalRowContaining = (row: GeneralSelectRow, text: RegExp) =>
    this.rowContaining(`settings-general-${row}`, text);
  private readonly ledgerSyncRow = byId("settings-general-ledgerSync");
  private readonly generalSheetOptions = (row: GeneralSelectRow) =>
    byId(`settings-general-${row}-sheet-options`);
  private readonly generalSheetSearch = (row: GeneralSelectRow) =>
    byId(`settings-general-${row}-sheet-search`);
  private readonly generalSheetOption = (row: GeneralSelectRow, label: string) =>
    byTextWithAncestorId({ text: label, id: `settings-general-${row}-sheet-options` });
  private readonly hiddenTokensButton = byId("setting-hiddenTokens-button");
  private readonly hiddenTokensSheet = byId("settings-hidden-assets-screen");
  private readonly hiddenToken = (tokenId: string) => byId(`hidden-token-${tokenId}`);
  private readonly hideBalanceToggle = byId("setting-hideBalance-toggle");
  private readonly appLockToggle = byId("setting-appLock-toggle");
  private readonly mevLearnMoreLink = byTextWithAncestorId({
    text: "Learn more",
    id: "settings-security",
  });
  private readonly privacyPolicyRow = byId("setting-privacyPolicy");
  private readonly aboutVersionRow = byId("settings-about-version");
  private readonly aboutFeedbackRow = byId("settings-about-feedback");
  private readonly helpScreen = byId("my-wallet-help-screen");
  private readonly helpRow = (row: HelpRow) => byId(`settings-help-${row}`);
  private readonly helpConfirmButton = byId("settings-help-confirm-button");
  private readonly backButton = byId("navigation-header-back-button");
  private readonly localizedText = (text: string) => byText(text);

  @Step("Expect Settings home to be displayed")
  async expectSettingsHomeDisplayed() {
    await this.homeScreen.waitVisible(TIMEOUT.medium);
    for (const section of HOME_SECTIONS) {
      await this.sectionRow(section).expectVisible();
    }
  }

  @Step("Open Settings section {{{0}}}")
  async goToSection(section: NewSettingsSection) {
    await this.sectionRow(section).tap();
    await this.sectionRoot(section).waitVisible(TIMEOUT.medium);
  }

  @Step("Go back from Settings section")
  async goBack() {
    await this.backButton.tap();
  }

  @Step("Leave Settings back to My Wallet")
  async leaveSettings() {
    await this.goBack();
    await this.goBack();
  }

  @Step("Expect section {{{0}}} to be displayed")
  async expectSectionDisplayed(section: NewSettingsSection) {
    await this.sectionRoot(section).waitVisible(TIMEOUT.medium);
  }

  @Step("Expect Ledger Sync row to be displayed")
  async expectLedgerSyncRow() {
    await this.ledgerSyncRow.waitVisible(TIMEOUT.medium);
  }

  @Step("Open Ledger Sync from General settings")
  async openLedgerSync() {
    await this.ledgerSyncRow.tap();
  }

  @Step("Expect General row {{{0}}} to show {{{1}}}")
  async expectGeneralOption(row: GeneralSelectRow, value: string) {
    await this.generalRowContaining(row, new RegExp(escapeRegExp(value), "i")).expectVisible();
  }

  @Step("Select {{{1}}} in General row {{{0}}}")
  async selectGeneralOption(row: GeneralSelectRow, optionLabel: string) {
    await this.generalRow(row).tap();
    await this.generalSheetOptions(row).waitFullyVisible(TIMEOUT.medium);
    await this.generalSheetOption(row, optionLabel).tap();
  }

  @Step("Search {{{0.query}}} and select {{{0.optionLabel}}} in General row {{{0.row}}}")
  async searchAndSelectGeneralOption(options: SearchAndSelectGeneralOptionOptions) {
    const { row, query, optionLabel } = options;
    await this.generalRow(row).tap();
    await this.generalSheetOptions(row).waitFullyVisible(TIMEOUT.medium);
    await this.generalSheetSearch(row).replaceText(query);
    await this.generalSheetOption(row, optionLabel).tap();
  }

  @Step("Expect localized text {{{0}}}")
  async expectLocalizedText(text: string) {
    await this.localizedText(text).expectVisible();
  }

  @Step("Expect all rows of section {{{0}}}")
  async expectSectionRows(section: NewSettingsSection) {
    const testIds = SECTION_ROW_TEST_IDS[section] ?? [];
    for (const testId of testIds) {
      await this.row(testId).expectVisible();
    }
  }

  @Step("Open Hidden assets and expect hidden token {{{0}}}")
  async expectAssetManagementRowsAndHiddenAssets(tokenId: string) {
    await this.expectSectionRows("assetManagement");
    await this.hiddenTokensButton.tap();
    await this.hiddenTokensSheet.waitFullyVisible(TIMEOUT.medium);
    await this.hiddenToken(tokenId).expectVisible();
  }

  @Step("Go back from Hidden assets")
  async closeHiddenAssets() {
    await this.backButton.tap();
  }

  private async expectSwitchChecked(testId: string, expected: boolean) {
    const toggle = this.rowToggle(testId);
    await toggle.waitVisible(TIMEOUT.medium);
    const attrs = await toggle.getAttributes();
    if ("checked" in attrs && typeof attrs.checked === "boolean") {
      jestExpect(attrs.checked).toBe(expected);
    } else if ("value" in attrs && attrs.value !== undefined) {
      jestExpect(attrs.value === "1").toBe(expected);
    } else if ("selected" in attrs && typeof attrs.selected === "boolean") {
      jestExpect(attrs.selected).toBe(expected);
    } else {
      throw new Error(`${testId}-toggle exposes no checked state on ${device.getPlatform()}`);
    }
  }

  @Step("Expect Password toggle to be {{{0}}}")
  async expectPasswordToggleValue(value: "ON" | "OFF") {
    // Android: the Lumen Switch exposes no checked state to Detox, so only its presence is checked.
    // Follow-up: make the Lumen Switch checkable on Android, then assert the state here too.
    if (isAndroid()) {
      await this.appLockToggle.waitVisible(TIMEOUT.medium);
      return;
    }
    await this.expectSwitchChecked("setting-appLock", value === "ON");
  }

  @Step("Toggle Password in Security settings")
  async togglePassword() {
    await this.appLockToggle.tap();
  }

  @Step("Expect MEV protection Learn more link to be visible")
  async expectMevLearnMoreLinkVisible() {
    await this.mevLearnMoreLink.expectVisible();
  }

  @Step("Turn on Hide balance")
  async turnOnHideBalance() {
    await this.hideBalanceToggle.tap();
    // Android: the balance effect is asserted by the caller (expectTotalBalanceHidden).
    if (!isAndroid()) {
      await this.expectSwitchChecked("setting-hideBalance", true);
    }
  }

  @Step("Expect Privacy elements and toggles on (soft asserts)")
  async expectPrivacyElementsSoft(): Promise<string[]> {
    const failures: string[] = [];
    for (const testId of PRIVACY_TOGGLE_TEST_IDS) {
      try {
        await this.row(testId).expectVisible();
        // Android: see expectPasswordToggleValue, only the toggle's presence is checked.
        if (isAndroid()) {
          await this.rowToggle(testId).waitVisible(TIMEOUT.medium);
        } else {
          await this.expectSwitchChecked(testId, true);
        }
      } catch (error) {
        failures.push(`Privacy toggle ${testId}: ${String(error)}`);
      }
    }
    try {
      await this.privacyPolicyRow.expectVisible();
    } catch (error) {
      failures.push(`Privacy policy row: ${String(error)}`);
    }
    return failures;
  }

  @Step("Expect About elements (soft asserts)")
  async expectAboutElementsSoft(): Promise<string[]> {
    const failures: string[] = [];
    try {
      await this.aboutVersionRow.expectVisible();
    } catch (error) {
      failures.push(`About version row: ${String(error)}`);
    }
    for (const testId of ABOUT_LINK_TEST_IDS) {
      try {
        await this.row(testId).expectVisible();
      } catch (error) {
        failures.push(`About link ${testId}: ${String(error)}`);
      }
    }
    return failures;
  }

  @Step("Expect About feedback row to be {{{0}}}")
  async expectAboutFeedbackRow(state: "visible" | "hidden") {
    if (state === "visible") {
      await this.aboutFeedbackRow.expectVisible();
    } else {
      await this.aboutFeedbackRow.expectNotExist();
    }
  }

  @Step("Expect Help rows to be displayed (soft asserts)")
  async expectHelpRowsSoft(): Promise<string[]> {
    const failures: string[] = [];
    await this.helpScreen.waitVisible(TIMEOUT.medium);
    for (const row of HELP_MOBILE_ROWS) {
      try {
        await this.helpRow(row).expectVisible();
      } catch (error) {
        failures.push(`Help row ${row}: ${String(error)}`);
      }
    }
    return failures;
  }

  @Step("Tap Help row {{{0}}}")
  async tapHelpRow(row: HelpRow) {
    await this.helpRow(row).tap();
  }

  @Step("Expect Help confirm button to be visible")
  async expectHelpConfirmVisible() {
    await this.helpConfirmButton.waitFullyVisible(TIMEOUT.medium);
  }

  @Step("Confirm Help action")
  async confirmHelpAction() {
    await this.helpConfirmButton.waitFullyVisible(TIMEOUT.medium);
    await this.helpConfirmButton.tap();
  }
}
