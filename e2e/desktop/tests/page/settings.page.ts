import { AppPage } from "tests/page/abstractClasses";
import { step } from "tests/misc/reporters/step";
import { expect } from "@playwright/test";
import axios from "axios";
import * as path from "path";
import { FileUtils } from "tests/utils/fileUtils";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { runWithExclusiveLock } from "@ledgerhq/live-e2e-shared/exclusiveLock";
import { isNewSettingsEnabled } from "tests/utils/featureFlagUtils";
import { NewSettingsPage } from "tests/page/newSettings.page";
import { MyWalletPage } from "tests/page/myWallet.page";

export class SettingsPage extends AppPage {
  private readonly newSettings = new NewSettingsPage(this.page, this.electronApp);
  private readonly myWallet = new MyWalletPage(this.page);
  private static readonly EXPORT_LOGS_SOURCE_PATH = path.resolve("./ledgerwallet-logs.txt");
  private static readonly EXPORT_LOGS_ARTIFACT_PATH = path.resolve(
    __dirname,
    "../artifacts/ledgerwallet-logs.txt",
  );

  private syncWalletSyncButton = this.page.getByTestId("button-sync-walletSync");
  private manageWalletSyncButton = this.page.getByTestId("button-manage-walletSync");
  private readonly walletSyncRow = this.page.getByTestId("setting-walletSync");
  private clearCacheButton = this.page.getByRole("button", { name: "Clear" });
  private confirmButton = this.page.getByRole("button", { name: "Confirm" });
  private accountsTab = this.page.getByTestId("settings-accounts-tab");
  private helpTab = this.page.getByTestId("settings-help-tab");
  private ledgerSupport = this.page.getByTestId("ledgerSupport-link");
  private resetAppButton = this.page.getByTestId("reset-button");
  private viewUserDataButton = this.page.getByTestId("view-user-data-button");
  private exportLogsButton = this.page.getByTestId("export-logs-button");
  private launchOnboardingButton = this.page.getByRole("button", { name: "Launch" });

  readonly counterValueSelector = this.page.locator(
    "[data-testid='setting-countervalue-dropDown'] .select__value-container",
  );
  private counterValueSearchBar = this.page.locator('[placeholder="Search"]');
  private counterValueDropdownChoiceEuro = this.page.locator(".select__option");
  readonly languageSelector = this.page.locator(
    "[data-testid='setting-language-dropDown'] .select__value-container",
  );
  private readonly themeSelector = this.page.locator(
    "[data-testid='setting-theme-dropDown'] .select__value-container",
  );
  private readonly selectOptions = this.page.locator("div.select__option");
  private readonly rootElement = this.page.locator("html");
  readonly generalTab = this.page.getByTestId("settings-display-tab");
  readonly languageRow = this.page.getByTestId("setting-language-dropDown");
  private readonly deviceLanguagesLoaded = this.languageRow.getByLabel("Select language");
  readonly counterValueRow = this.page.getByTestId("setting-countervalue-dropDown");
  readonly themeRow = this.page.getByTestId("setting-theme-dropDown");
  readonly hideEmptyTokenAccountsToggle = this.page.getByTestId("hideEmptyTokenAccounts");

  @step("Expect the Settings page to be visible")
  async expectSettingsPageVisible() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.expectSettingsHome();
      return;
    }
    await expect(this.generalTab).toBeVisible();
  }

  @step("Go to Settings Accounts tab")
  async goToAccountsTab() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.goToSection("assetManagement");
      return;
    }
    await this.accountsTab.click();
  }

  @step("Go to Settings Help tab")
  async goToHelpTab() {
    if (await isNewSettingsEnabled(this.page)) {
      await expect(this.page.getByTestId("my-wallet-actions-list")).toBeHidden();
      await this.myWallet.openMyWalletPopover();
      await this.myWallet.clickHelpTile();
      await this.newSettings.expectHelpPageDisplayed();
      return;
    }
    await this.helpTab.click();
  }

  @step("Launch onboarding from the Help tab")
  async launchOnboarding() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.clickHelpRow("launchOnboarding");
      return;
    }
    await this.launchOnboardingButton.click();
  }

  @step("Change counter value to $0")
  async changeCounterValue(currency: string) {
    if (await isNewSettingsEnabled(this.page)) {
      const optionLabel = currency.charAt(0).toUpperCase() + currency.slice(1);
      await this.newSettings.searchAndSelectGeneralOption({
        row: "currency",
        query: currency,
        optionLabel,
      });
      return;
    }
    await this.counterValueSelector.click();
    await this.counterValueSearchBar.fill(currency);
    await this.counterValueDropdownChoiceEuro.click();
  }

  @step("Expect counter value to be $0")
  async expectCounterValue(currency: string) {
    if (await isNewSettingsEnabled(this.page)) {
      const code = currency.split(" - ").at(-1) ?? currency;
      await this.newSettings.expectGeneralOption("currency", code);
      return;
    }
    await expect(this.counterValueSelector).toHaveText(currency);
  }

  @step("Change language to $0")
  async changeLanguage(languageLabel: string) {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.selectGeneralOption("language", languageLabel);
      return;
    }
    await this.languageSelector.click({ timeout: TIMEOUT.xxxlarge });
    await this.selectOptions
      .filter({ hasText: languageLabel })
      .click({ timeout: TIMEOUT.xxxlarge });
  }

  @step("Expect language to be selected: $0")
  async expectLanguageSelected(languageLabel: string) {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.expectGeneralOption("language", languageLabel);
      return;
    }
    await expect(this.languageSelector).toHaveText(languageLabel);
  }

  /** The select only gets this label once the device languages are available. */
  @step("Expect the device languages to be loaded")
  async expectDeviceLanguagesLoaded() {
    if (await isNewSettingsEnabled(this.page)) return;
    await expect(this.deviceLanguagesLoaded).toBeAttached();
  }

  @step("Change theme to $0")
  async changeTheme(themeLabel: string) {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.selectGeneralOption("theme", themeLabel);
      return;
    }
    await expect(this.themeSelector).toBeVisible();
    await this.themeSelector.click();
    const option = this.selectOptions.filter({ hasText: themeLabel });
    await expect(option).toBeVisible();
    await option.click();
  }

  @step("Expect theme to be selected: $0")
  async expectThemeSelected(themeLabel: string) {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.expectGeneralOption("theme", themeLabel);
      return;
    }
    await expect(this.themeSelector).toHaveText(themeLabel);
  }

  @step("Expect the app to render the $0 color scheme")
  async expectAppColorScheme(colorScheme: "light" | "dark") {
    await this.softExpect(async soft => {
      await soft(this.rootElement).toHaveClass(new RegExp(String.raw`\b${colorScheme}\b`));
    });
  }

  @step("Expect General settings tab to show $0")
  async expectGeneralTabLabel(text: string) {
    await expect(this.generalTab).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.generalTab).toContainText(text);
    });
  }

  @step("Expect language row title to be $0")
  async expectLanguageRowTranslation(text: string) {
    await expect(this.languageRow).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.languageRow).toContainText(text);
    });
  }

  @step("Expect counter value row title to be $0")
  async expectCounterValueRowTranslation(text: string) {
    await expect(this.counterValueRow).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.counterValueRow).toContainText(text);
    });
  }

  @step("Expect theme row title to be $0")
  async expectThemeRowTranslation(text: string) {
    await expect(this.themeRow).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.themeRow).toContainText(text);
    });
  }

  @step("Expect counter value row to contain characters matching $0")
  async expectCounterValueRowCharacterSet(regex: RegExp) {
    await expect(this.counterValueRow).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.counterValueRow).toContainText(regex);
    });
  }

  @step("Click 'Hide Empty Token Accounts' toggle")
  async clickHideEmptyTokenAccountsToggle() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.turnOnHideEmptyAccounts();
      return;
    }
    await this.hideEmptyTokenAccountsToggle.click();
  }

  @step("Click 'Sync' to open Ledger Sync activation drawer")
  async clickSyncLedgerSync() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.openLedgerSync();
      return;
    }
    await this.syncWalletSyncButton.click();
  }

  @step("Open Ledger Sync Manager")
  async openManageLedgerSync() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.openLedgerSync();
      return;
    }
    await this.manageWalletSyncButton.click();
  }

  @step("Expect Ledger Sync settings entry point to be visible")
  async expectLedgerSyncSettingsEntryPoint() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.expectLedgerSyncRow();
      return;
    }
    await expect(this.manageWalletSyncButton.or(this.syncWalletSyncButton)).toBeVisible();
  }

  @step("Expect Ledger Sync settings row to be visible")
  async expectLedgerSyncSettingsRow() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.expectLedgerSyncRow();
      return;
    }
    await expect(this.walletSyncRow).toBeVisible({ timeout: TIMEOUT.xxlarge });
  }

  @step("Clear cache")
  async clearCache() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.clickHelpRow("clearCache");
      await this.newSettings.confirmHelpAction();
      return;
    }
    await this.clearCacheButton.click();
    await this.confirmButton.click();
  }

  @step("expect Ledger Support URL to be correct")
  async expectLedgerSupportUrlToBeCorrect() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.expectHelpLink("support", "support.ledger.com");
      return;
    }
    await expect(this.ledgerSupport).toBeVisible();
    const url = await this.ledgerSupport.getAttribute("href");
    const status = url
      ? await axios.get(url, { timeout: TIMEOUT.medium, validateStatus: () => true }).then(
          response => response.status,
          (error: Error) => error.message,
        )
      : "no href";
    await this.softExpect(async soft => {
      await soft(this.ledgerSupport).toHaveAttribute("href", "https://support.ledger.com");
      soft(status, `GET ${url}`).toBe(200);
    });
  }

  @step("Reset App")
  async resetApp() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.clickHelpRow("resetApp");
      return;
    }
    await this.resetAppButton.click();
  }

  @step("check View User Data button is enabled")
  async checkViewUserDataButtonIsEnabled() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.expectHelpRowEnabled("viewUserData");
      return;
    }
    await expect(this.viewUserDataButton).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.viewUserDataButton).toBeEnabled();
    });
  }

  @step("Click on export logs")
  async clickExportLogs() {
    if (await isNewSettingsEnabled(this.page)) {
      await this.newSettings.clickHelpRow("saveLogs");
      return;
    }
    await this.exportLogsButton.click();
  }

  // The app always writes to the same file, so parallel tests exporting logs must not interleave.
  @step("Export logs and move them to artifacts")
  async exportLogsToArtifacts() {
    await runWithExclusiveLock(
      { targets: [{ lockKey: "ledgerwallet-logs" }], label: "export-logs" },
      async () => {
        await this.clickExportLogs();
        await this.expectExportLogsFileCreated();
        await this.moveExportedLogsToArtifacts();
      },
    );
  }

  @step("Expect exported logs file to be created")
  async expectExportLogsFileCreated() {
    const timeout = TIMEOUT.small;
    const fileExists = await FileUtils.waitForFileToExist(
      SettingsPage.EXPORT_LOGS_SOURCE_PATH,
      timeout,
    );
    expect(
      fileExists,
      `Export file was not created at ${SettingsPage.EXPORT_LOGS_SOURCE_PATH} within ${timeout}ms`,
    ).toBeTruthy();
  }

  // Electron writes the logs to process.cwd(); move them under tests/artifacts so Playwright/CI collects them and the repo root stays clean (same pattern as swap.page.ts and history.page.ts).
  @step("Move exported logs to artifacts folder")
  async moveExportedLogsToArtifacts() {
    await FileUtils.waitForFileAndMove({
      sourcePath: SettingsPage.EXPORT_LOGS_SOURCE_PATH,
      targetPath: SettingsPage.EXPORT_LOGS_ARTIFACT_PATH,
    });
  }
}
