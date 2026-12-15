import { expect, type Locator } from "@playwright/test";
import { AppPage } from "tests/page/abstractClasses";
import { step } from "tests/misc/reporters/step";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { captureExternalUrls, getOpenedExternalUrls } from "tests/utils/electronUtils";

export type NewSettingsSection =
  | "general"
  | "assetManagement"
  | "security"
  | "privacy"
  | "about"
  | "developer"
  | "debug";

export type GeneralSelectRow = "theme" | "language" | "region" | "currency";

const SECTION_ROOT_TEST_IDS: Record<NewSettingsSection, string> = {
  general: "settings-general",
  assetManagement: "settings-asset-management",
  security: "settings-security",
  privacy: "settings-privacy",
  about: "settings-about",
  developer: "settings-developer",
  debug: "settings-debug",
};

export type SearchAndSelectGeneralOptionOptions = Readonly<{
  row: GeneralSelectRow;
  query: string;
  optionLabel: string;
}>;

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

const HOME_SECTIONS = ["general", "assetManagement", "security", "privacy", "about"] as const;

const ABOUT_LINK_TEST_IDS = [
  "settings-about-terms",
  "settings-about-x",
  "settings-about-instagram",
  "settings-about-github",
] as const;

const HELP_DESKTOP_ROWS = [
  "support",
  "academy",
  "saveLogs",
  "status",
  "clearCache",
  "viewUserData",
  "repairDevice",
  "launchOnboarding",
  "resetApp",
] as const;

const HELP_SLOT_ROWS = new Set<HelpActionRow>(["saveLogs"]);

export type ExternalLinkRow = "terms" | "x" | "instagram" | "github" | "privacyPolicy";

const EXTERNAL_LINK_ROW_TEST_IDS: Record<ExternalLinkRow, string> = {
  terms: "settings-about-terms",
  x: "settings-about-x",
  instagram: "settings-about-instagram",
  github: "settings-about-github",
  privacyPolicy: "setting-privacyPolicy",
};

export type HelpRow = (typeof HELP_DESKTOP_ROWS)[number];

export type HelpActionRow =
  | "saveLogs"
  | "clearCache"
  | "viewUserData"
  | "launchOnboarding"
  | "resetApp";

const DEVELOPER_UNLOCK_TAPS = 5;

export type GeneralLabels = Readonly<{
  title: string;
  section: string;
  theme: string;
  language: string;
  currency: string;
}>;

export class NewSettingsPage extends AppPage {
  private readonly settingsPage = this.page.getByTestId("settings-page");
  private readonly aboutVersionRow = this.page.getByTestId("settings-about-version");
  private readonly aboutFeedbackRow = this.page.getByTestId("settings-about-feedback");
  private readonly passwordRows = [
    this.page.getByTestId("setting-changePassword"),
    this.page.getByTestId("setting-autoLock"),
  ];
  private readonly rowToggle = (rowTestId: string) => this.page.getByTestId(`${rowTestId}-toggle`);
  private readonly sectionTab = (section: NewSettingsSection) =>
    this.page.getByTestId(`settings-tab-${section}`);
  private readonly generalRow = (row: GeneralSelectRow) =>
    this.page.getByTestId(`settings-general-${row}`);
  private readonly helpRow = (row: HelpRow) => this.page.getByTestId(`settings-help-${row}`);
  private readonly helpRowButton = (row: HelpActionRow) =>
    HELP_SLOT_ROWS.has(row)
      ? this.helpRow(row).getByRole("button")
      : this.page.getByTestId(`settings-help-${row}-button`);
  private readonly hiddenToken = (tokenId: string) =>
    this.page.getByTestId(`hidden-token-${tokenId}`);
  private readonly hideBalanceToggle = this.rowToggle("setting-hideBalance");
  private readonly installLanguageButton = this.page.getByTestId("install-language-button");
  private readonly hiddenTokensButton = this.page
    .getByTestId("setting-hiddenTokens")
    .getByRole("button");
  private readonly hiddenTokensSheet = this.page.getByTestId(
    "settings-asset-management-hidden-tokens",
  );
  private readonly mevLearnMoreLink = this.page
    .getByTestId("setting-mevProtection")
    .getByText(/learn more/i);
  private readonly helpConfirmButton = this.page.getByTestId("settings-help-confirm-button");
  private readonly dropdownSearch = this.page
    .getByRole("dialog")
    .getByRole("combobox", { expanded: true });
  private readonly helpPage = this.page.getByTestId("settings-help");
  private readonly appLockToggle = this.rowToggle("setting-appLock");
  private readonly hideEmptyAccountsToggle = this.rowToggle("setting-hideEmptyTokenAccounts");
  private readonly passwordDialog = this.page.getByTestId("security-password-dialog");
  private readonly passwordInput = this.page.getByTestId("security-password-dialog-input");
  private readonly passwordSubmitButton = this.page.getByTestId("security-password-dialog-submit");
  private readonly ledgerSyncButton = this.page
    .getByTestId("settings-general-ledgerSync")
    .getByRole("button");

  private async submitPassword(password: string) {
    await this.passwordInput.fill(password);
    await this.passwordSubmitButton.click();
  }

  private async expectClickOpensUrl(target: Locator, urlPart: string) {
    if (!this.electronApp) throw new Error("No electronApp instance");
    const electronApp = this.electronApp;
    await captureExternalUrls(electronApp);
    await target.click();
    await expect
      .poll(() => getOpenedExternalUrls(electronApp), { timeout: TIMEOUT.small })
      .toContainEqual(expect.stringContaining(urlPart));
  }

  @step("Expect the $0 row to open a URL containing $1")
  async expectExternalLink(row: ExternalLinkRow, urlPart: string) {
    await this.expectClickOpensUrl(this.page.getByTestId(EXTERNAL_LINK_ROW_TEST_IDS[row]), urlPart);
  }

  @step("Expect the Help $0 row to open a URL containing $1")
  async expectHelpLink(row: "support" | "academy" | "status", urlPart: string) {
    await this.expectClickOpensUrl(this.helpRow(row), urlPart);
  }

  @step("Expect the MEV protection Learn more link to open a URL containing $0")
  async expectMevLearnMoreLink(urlPart: string) {
    await this.expectClickOpensUrl(this.mevLearnMoreLink, urlPart);
  }

  @step("Search and select an option in the General dropdown")
  async searchAndSelectGeneralOption(options: SearchAndSelectGeneralOptionOptions) {
    const { row, query, optionLabel } = options;
    await this.generalRow(row).getByRole("combobox").click();
    await this.dropdownSearch.fill(query);
    const option = this.page.getByRole("option", { name: optionLabel });
    await expect(option).toHaveCount(1);
    await option.click();
  }

  @step("Expect the About version to be $0")
  async expectAboutVersion(version: string) {
    await expect(this.aboutVersionRow).toContainText(version);
  }

  @step("Expect the Privacy toggles to be on")
  async expectPrivacyTogglesOn() {
    await this.softExpect(async soft => {
      for (const testId of PRIVACY_TOGGLE_TEST_IDS) {
        await soft(this.rowToggle(testId)).toBeChecked();
      }
    });
  }

  @step("Expect the device language drawer to be displayed")
  async expectDeviceLanguageDrawer() {
    await expect(this.installLanguageButton).toBeVisible();
  }

  @step("Click $0 in Help")
  async clickHelpRow(row: HelpActionRow) {
    await this.helpRowButton(row).click();
  }

  @step("Confirm the Help action")
  async confirmHelpAction() {
    await this.helpConfirmButton.click();
  }

  @step("Expect the Help $0 row to be enabled")
  async expectHelpRowEnabled(row: HelpActionRow) {
    await expect(this.helpRowButton(row)).toBeEnabled();
  }

  @step("Expect Settings to open on General with its section tabs")
  async expectSettingsHome() {
    await expect(this.settingsPage).toBeVisible();
    await this.expectSectionDisplayed("general");
    for (const section of HOME_SECTIONS) {
      await expect(this.sectionTab(section)).toBeVisible();
    }
  }

  @step("Expect the Settings title to be $0")
  async expectSettingsTitle(title: string) {
    await expect(this.settingsPage.getByText(title, { exact: true })).toBeVisible();
  }

  @step("Expect the Help page to be displayed")
  async expectHelpPageDisplayed() {
    await expect(this.helpPage).toBeVisible();
  }

  @step("Turn on Password with $0")
  async turnOnPassword(password: string) {
    await this.appLockToggle.click();
    await this.submitPassword(password);
    await this.submitPassword(password);
    await expect(this.passwordDialog).toBeHidden();
    await expect(this.appLockToggle).toBeChecked();
  }

  @step("Expect Password to be off")
  async expectPasswordOff() {
    await expect(this.appLockToggle).not.toBeChecked();
  }

  @step("Turn on Hide empty accounts")
  async turnOnHideEmptyAccounts() {
    await this.hideEmptyAccountsToggle.click();
    await expect(this.hideEmptyAccountsToggle).toBeChecked();
  }

  @step("Expect the Ledger Sync row to be displayed")
  async expectLedgerSyncRow() {
    await expect(this.ledgerSyncButton).toBeVisible({ timeout: TIMEOUT.xxlarge });
  }

  @step("Open Ledger Sync from the General row")
  async openLedgerSync() {
    await this.ledgerSyncButton.click();
  }

  @step("Wait for the device languages to load")
  async waitForDeviceLanguages() {
    await this.page.waitForResponse(
      response => response.url().includes("/language-package") && response.ok(),
    );
  }

  @step("Expect the General section and rows to show their translated titles")
  async expectGeneralLabels(labels: GeneralLabels) {
    await this.expectSettingsTitle(labels.title);
    await expect(this.sectionTab("general")).toContainText(labels.section);
    await this.softExpect(async soft => {
      await soft(this.generalRow("theme")).toContainText(labels.theme);
      await soft(this.generalRow("language")).toContainText(labels.language);
      await soft(this.generalRow("currency")).toContainText(labels.currency);
    });
  }

  @step("Go to the $0 Settings section")
  async goToSection(section: NewSettingsSection) {
    await this.sectionTab(section).click();
  }

  @step("Expect the $0 Settings section to be displayed")
  async expectSectionDisplayed(section: NewSettingsSection) {
    await expect(this.page.getByTestId(SECTION_ROOT_TEST_IDS[section])).toBeVisible();
  }

  @step("Expect the $0 Settings tab to be $1")
  async expectSectionTab(section: NewSettingsSection, state: "visible" | "hidden") {
    const tab = this.sectionTab(section);
    await (state === "visible" ? expect(tab).toBeVisible() : expect(tab).toBeHidden());
  }

  @step("Expect the $0 Settings section to list its rows")
  async expectSectionRows(section: NewSettingsSection) {
    for (const testId of SECTION_ROW_TEST_IDS[section] ?? []) {
      await expect(this.page.getByTestId(testId)).toBeVisible();
    }
  }

  @step("Expect the Asset management rows and the Hidden assets list")
  async expectAssetManagementRowsAndHiddenAssets(hiddenTokenId: string) {
    await this.expectSectionRows("assetManagement");
    await this.hiddenTokensButton.click();
    await expect(this.hiddenToken(hiddenTokenId)).toBeVisible();
  }

  @step("Close the Hidden assets list")
  async closeHiddenAssets() {
    await this.page.keyboard.press("Escape");
    await expect(this.hiddenTokensSheet).toBeHidden();
  }

  @step("Expect the Privacy toggles and the privacy policy row")
  async expectPrivacyElements() {
    await this.softExpect(async soft => {
      for (const testId of PRIVACY_TOGGLE_TEST_IDS) {
        await soft(this.page.getByTestId(testId)).toBeVisible();
      }
      await soft(this.page.getByTestId(EXTERNAL_LINK_ROW_TEST_IDS.privacyPolicy)).toBeVisible();
    });
  }

  @step("Expect the About version and links")
  async expectAboutElements() {
    await this.softExpect(async soft => {
      await soft(this.aboutVersionRow).toBeVisible();
      for (const testId of ABOUT_LINK_TEST_IDS) {
        await soft(this.page.getByTestId(testId)).toBeVisible();
      }
    });
  }

  @step("Turn on Hide balance")
  async turnOnHideBalance() {
    await this.hideBalanceToggle.click();
    await expect(this.hideBalanceToggle).toBeChecked();
  }

  @step("Expect the Help rows to be listed")
  async expectHelpRows() {
    await this.softExpect(async soft => {
      for (const row of HELP_DESKTOP_ROWS) {
        await soft(this.helpRow(row)).toBeVisible();
      }
    });
  }

  @step("Expect the password rows to be hidden while no password is set")
  async expectPasswordRowsHidden() {
    for (const row of this.passwordRows) {
      await expect(row).toBeHidden();
    }
  }

  @step("Expect the About feedback row to be $0")
  async expectAboutFeedbackRow(state: "visible" | "hidden") {
    await (state === "visible"
      ? expect(this.aboutFeedbackRow).toBeVisible()
      : expect(this.aboutFeedbackRow).toBeHidden());
  }

  @step("Click the app version to unlock developer tools")
  async unlockDeveloperTools() {
    for (let tap = 0; tap < DEVELOPER_UNLOCK_TAPS; tap++) {
      await this.aboutVersionRow.click();
    }
  }

  @step("Select $1 in the General $0 dropdown")
  async selectGeneralOption(row: GeneralSelectRow, optionLabel: string) {
    await this.generalRow(row).getByRole("combobox").click();
    const option = this.page.getByRole("option", { name: optionLabel });
    await expect(option).toHaveCount(1);
    await option.click();
  }

  @step("Expect the General $0 dropdown to show $1")
  async expectGeneralOption(row: GeneralSelectRow, optionLabel: string) {
    await expect(this.generalRow(row).getByRole("combobox")).toContainText(optionLabel);
  }
}
