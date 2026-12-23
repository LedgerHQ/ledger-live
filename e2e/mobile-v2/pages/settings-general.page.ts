import { INTERVAL, TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { byId, byText, type ElementHandle } from "@e2e-mobile/components/ElementHandle";
import { AppLockPage } from "@e2e-mobile/pages/app-lock.page";
import { NewSettingsPage } from "@e2e-mobile/pages/new-settings.page";
import { sendToHomeAndBack } from "@e2e-mobile/utils/DeviceUtils";
import { isFeatureEnabled } from "@e2e-mobile/utils/featureFlags";
import { newSettingsLabels } from "@e2e-mobile/utils/NewSettingsUtils";
import { step } from "@wdio/allure-reporter";

const REVAMPED_LOCK_GRACE_MS = INTERVAL.long;

export type TranslatedRow = "language" | "currency" | "dateFormat";

type TranslatedRowOptions = {
  row: TranslatedRow;
  expectedText: string;
};

export type AppliedLanguage = {
  locale: string;
  localization: string;
  characterSet: RegExp;
  translatedLabels: { row: TranslatedRow; text: string }[];
};

export class SettingsGeneralPage {
  private readonly appLock = new AppLockPage();
  private readonly newSettings = new NewSettingsPage();
  private readonly passwordSettingsSwitch = byId("password-settings-switch");
  private readonly passwordTextInput = byId("password-text-input");
  private readonly enterLanguageMenuButton = byId("language-button");
  private readonly countervalueSettingsRow = byId("countervalue-settings-row");
  private readonly languageScrollView = byId("scrollView-language-change");
  private readonly languageOption = (locale: string) => byId(`language-option-${locale}`);
  private readonly translatedRows: Record<TranslatedRow, ElementHandle> = {
    language: this.enterLanguageMenuButton,
    currency: this.countervalueSettingsRow,
    dateFormat: byId("data-format-button"),
  };
  private readonly localizedText = (text: string) => byText(text);

  async togglePassword() {
    await step("Toggle password", async () => {
      if (isFeatureEnabled("newSettings")) {
        await this.newSettings.togglePassword();
        return;
      }
      await this.passwordSettingsSwitch.tap();
    });
  }

  async expectPasswordToggleValue(value: "ON" | "OFF") {
    await step(`Expect password toggle to be ${value}`, async () => {
      if (isFeatureEnabled("newSettings")) {
        await this.newSettings.expectPasswordToggleValue(value);
        return;
      }
      const expected = value === "ON";
      await this.passwordSettingsSwitch.expectToggleValue(expected);
    });
  }

  async enterNewPassword(passwordText: string) {
    await step("Enter new password", async () => {
      // iOS keeps the add screen's field under the confirm screen's, which comes last
      await this.passwordTextInput.atIndex(-1).replaceText(passwordText, { submit: true });
    });
  }

  async navigateToLanguageSelect() {
    if (isFeatureEnabled("newSettings")) {
      return;
    }
    await step("Navigate to language select", async () => {
      await this.enterLanguageMenuButton.tap();
    });
  }

  async selectLanguage(locale: string) {
    await step(`Select language ${locale}`, async () => {
      if (isFeatureEnabled("newSettings")) {
        await this.newSettings.selectGeneralOption("language", locale);
        return;
      }
      await this.languageOption(locale).scrollTo(this.languageScrollView);
      await this.languageOption(locale).tap();
    });
  }

  async expectPreferredCurrencyButton() {
    await step("Expect preferred currency button", async () => {
      if (isFeatureEnabled("newSettings")) {
        await this.newSettings.expectSectionDisplayed("security");
        return;
      }
      await this.countervalueSettingsRow.expectVisible();
    });
  }

  async expectLanguageApplied(language: AppliedLanguage) {
    await step(`Expect the General settings to be in ${language.locale}`, async () => {
      if (isFeatureEnabled("newSettings")) {
        const labels = newSettingsLabels(language.locale);
        await this.newSettings.expectLocalizedText(labels.section);
        await this.newSettings.expectGeneralOption("language", labels.language);
        await this.newSettings.expectGeneralOption("currency", labels.currency);
        await this.newSettings.expectGeneralOption("dateFormat", labels.dateFormat);
        return;
      }
      await this.expectLocalizedText(language.localization);
      await this.expectCharacterSet("currency", language.characterSet);
      for (const label of language.translatedLabels) {
        await this.expectTranslatedRow({ row: label.row, expectedText: label.text });
      }
    });
  }

  private async expectLocalizedText(text: string) {
    await step(`Expect localized text ${text}`, async () => {
      await this.localizedText(text).expectVisible();
    });
  }

  private async expectCharacterSet(row: TranslatedRow, pattern: RegExp) {
    await step(`Expect character set ${pattern} in ${row}`, async () => {
      await this.translatedRows[row].expectAccessibilityLabel(pattern);
    });
  }

  private async expectTranslatedRow(options: TranslatedRowOptions) {
    const { row, expectedText } = options;
    await step(`Expect translated row ${row} to be ${expectedText}`, async () => {
      await this.translatedRows[row].expectAccessibilityLabel(expectedText);
    });
  }

  async setupPasswordAndLock(password: string) {
    await step("Setup password and lock", async () => {
      await this.expectPasswordToggleValue("OFF");
      await this.togglePassword();
      await this.enterNewPassword(password);
      await this.enterNewPassword(password);
      await this.expectPasswordToggleValue("ON");
      await this.sendToBackgroundAndBack();
    });
  }

  async setupRevampedPasswordAndLock(password: string) {
    await step("Set up a revamped password and lock the app", async () => {
      await this.appLock.choosePassword(password);
      await this.appLock.confirmPassword(password);
      if (!isFeatureEnabled("newSettings")) {
        await this.passwordSettingsSwitch.waitVisible(TIMEOUT.medium);
      }
      await this.expectPasswordToggleValue("ON");
      await this.sendToBackgroundAndBack(REVAMPED_LOCK_GRACE_MS);
    });
  }

  private async sendToBackgroundAndBack(awayMs = 0) {
    // Android only locks after a delay in the background:
    // https://github.com/LedgerHQ/ledger-live/blob/9a9d649c1175ecf1a884a0ae615dba96b208c374/apps/ledger-live-mobile/src/context/AuthPass/auth.hooks.ts#L54-L61
    await sendToHomeAndBack(awayMs + (driver.isAndroid ? INTERVAL.long : 0));
  }
}
