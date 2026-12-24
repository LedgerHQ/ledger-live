import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { byId, byText } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export type NewSettingsSection = "general" | "security";

export type GeneralSelectRow = "language" | "dateFormat" | "currency";

export type HelpRow = "support" | "academy" | "saveLogs" | "status" | "clearCache";

const SECTION_ROOT_TEST_IDS: Record<NewSettingsSection, string> = {
  general: "settings-general",
  security: "settings-security",
};

export class NewSettingsPage {
  private readonly sectionRow = (section: NewSettingsSection) => byId(`settings-home-${section}`);
  private readonly sectionRoot = (section: NewSettingsSection) =>
    byId(SECTION_ROOT_TEST_IDS[section]);
  private readonly generalRow = (row: GeneralSelectRow) => byId(`settings-general-${row}`);
  private readonly generalSheetOptions = (row: GeneralSelectRow) =>
    byId(`settings-general-${row}-sheet-options`);
  private readonly generalSheetOption = (row: GeneralSelectRow, value: string) =>
    byId(`settings-general-${row}-sheet-option-${value}`);
  private readonly appLockToggle = byId("setting-appLock-toggle");
  private readonly localizedText = (text: string) => byText(text);
  private readonly homeScreen = byId("settings-home");
  private readonly backButton = byId("navigation-header-back-button");
  private readonly myWalletHelpAction = byId("my-wallet-quick-action-help");
  private readonly helpScreen = byId("my-wallet-help-screen");
  private readonly helpRow = (row: HelpRow) => byId(`settings-help-${row}`);

  async goToSection(section: NewSettingsSection) {
    await step(`Open Settings section ${section}`, async () => {
      await this.sectionRow(section).tap();
      await this.sectionRoot(section).waitVisible(TIMEOUT.medium);
    });
  }

  async goToHelp() {
    await step("Open Help from My Wallet", async () => {
      await this.homeScreen.waitVisible(TIMEOUT.medium);
      await driver.waitUntil(async () => (await this.backButton.count()) === 1, {
        timeout: TIMEOUT.medium,
        timeoutMsg: "My Wallet's header is still on screen under Settings",
      });
      await this.backButton.tap();
      await this.myWalletHelpAction.tap();
      await this.helpScreen.waitVisible(TIMEOUT.medium);
    });
  }

  async tapHelpRow(row: HelpRow) {
    await step(`Tap Help row ${row}`, async () => {
      await this.helpRow(row).tap();
    });
  }

  async expectSectionDisplayed(section: NewSettingsSection) {
    await step(`Expect section ${section} to be displayed`, async () => {
      await this.sectionRoot(section).waitVisible(TIMEOUT.medium);
    });
  }

  async expectGeneralOption(row: GeneralSelectRow, value: string) {
    await step(`Expect General row ${row} to show ${value}`, async () => {
      await this.generalRow(row).expectAccessibilityLabel(value);
    });
  }

  async selectGeneralOption(row: GeneralSelectRow, value: string) {
    await step(`Select ${value} in General row ${row}`, async () => {
      await this.generalRow(row).tap();
      await this.generalSheetOptions(row).waitVisible(TIMEOUT.medium);
      await this.generalSheetOption(row, value).tap();
    });
  }

  async expectLocalizedText(text: string) {
    await step(`Expect localized text ${text}`, async () => {
      await this.localizedText(text).expectVisible();
    });
  }

  async expectPasswordToggleValue(value: "ON" | "OFF") {
    await step(`Expect Password toggle to be ${value}`, async () => {
      await this.appLockToggle.expectToggleValue(value === "ON", { timeout: TIMEOUT.medium });
    });
  }

  async togglePassword() {
    await step("Toggle Password in Security settings", async () => {
      await this.appLockToggle.tap();
    });
  }
}
