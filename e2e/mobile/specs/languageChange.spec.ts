import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { FF_NEW_SETTINGS_ENABLED, isNewSettingsPreset } from "@e2e/utils/featureFlagUtils";
import { newSettingsLabels } from "@e2e/utils/newSettingsUtils";

setTeamOwner(Team.WALLET_XP);
$TmsLink("B2CQA-2344");

const isSmokeTestRun = process.env.INPUTS_TEST_FILTER?.includes("@smoke");

const langButtonText = [
  {
    locale: "fr",
    lang: "Français",
    localization: "Général",
    characterSet: /[\u00C0-\u024F]/,
    translatedLabels: [
      { testId: "language-button", text: "Langue d\u2019affichage" },
      { testId: "countervalue-settings-row", text: "Monnaie préférée" },
      { testId: "data-format-button", text: "Format de date" },
    ],
    tags: ["@smoke", "@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"],
  },
  {
    locale: "ru",
    lang: "Русский",
    localization: "Общие",
    characterSet: /[\u0400-\u04FF]/,
    translatedLabels: [
      { testId: "language-button", text: "Язык" },
      { testId: "countervalue-settings-row", text: "Предпочтительная валюта" },
      { testId: "data-format-button", text: "Формат даты" },
    ],
    tags: ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"],
  },
  {
    locale: "ja",
    lang: "日本語",
    localization: "一般",
    characterSet: /[\u4E00-\u9FFF]/,
    translatedLabels: [
      { testId: "language-button", text: "表示言語" },
      { testId: "countervalue-settings-row", text: "優先する通貨" },
      { testId: "data-format-button", text: "日付形式" },
    ],
    tags: ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"],
  },
];

const nanoApp = AppInfos.ETHEREUM;
// Scope is decided while defining the tests, like the other new-settings specs.
const newSettingsOn = isNewSettingsPreset();

describe("Settings", () => {
  beforeAll(async () => {
    await app.init({
      speculosApp: nanoApp,
      cliCommands: [liveDataCommand(Account.ETH_1)],
      speculosForSetupOnly: true,
      featureFlags: newSettingsOn ? FF_NEW_SETTINGS_ENABLED : {},
    });
    await app.mainNavigation.waitForWallet40Ready();
    await app.mainNavigation.navigateToSettings();
    await app.settings.navigateToGeneralSettings();
  });

  for (const l10n of langButtonText) {
    const isSmoke = l10n.tags.includes("@smoke");
    const shouldSkip = isSmokeTestRun && !isSmoke;

    l10n.tags.forEach(tag => $Tag(tag));
    (shouldSkip ? it.skip : it)(`Change app language to ${l10n.lang}`, async () => {
      await app.settingsGeneral.navigateToLanguageSelect();
      await app.settingsGeneral.selectLanguage(l10n.lang);
      if (newSettingsOn) {
        const labels = newSettingsLabels(l10n.locale);
        await app.newSettings.expectLocalizedText(labels.section);
        await app.newSettings.expectGeneralOption("language", labels.language);
        await app.newSettings.expectGeneralOption("currency", labels.currency);
        await app.newSettings.expectGeneralOption("dateFormat", labels.dateFormat);
        return;
      }
      await app.settingsGeneral.expectLocalizedText(l10n.localization);
      await app.settingsGeneral.expectCharacterSet(
        l10n.translatedLabels[1].testId,
        l10n.characterSet,
      );
      for (const label of l10n.translatedLabels) {
        await app.settingsGeneral.expectTranslatedRow({
          testId: label.testId,
          expectedText: label.text,
        });
      }
    });
  }
});
