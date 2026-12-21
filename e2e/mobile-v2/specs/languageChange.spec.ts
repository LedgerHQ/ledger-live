import pages from "@e2e-mobile/pages/pages";
import type { TranslatedRow } from "@e2e-mobile/pages/settings-general.page";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { isFeatureEnabled } from "@e2e-mobile/utils/featureFlags";
import { newSettingsLabels } from "@e2e-mobile/utils/NewSettingsUtils";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { AppInfos } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { isSmokeRun } from "@e2e-mobile/utils/TestFilter";

type LanguageCase = {
  locale: string;
  lang: string;
  localization: string;
  characterSet: RegExp;
  translatedLabels: { row: TranslatedRow; text: string }[];
  tags: string[];
};

const langButtonText: LanguageCase[] = [
  {
    locale: "fr",
    lang: "Français",
    localization: "Général",
    characterSet: /[À-ɏ]/,
    translatedLabels: [
      { row: "language", text: "Langue d’affichage" },
      { row: "currency", text: "Monnaie préférée" },
      { row: "dateFormat", text: "Format de date" },
    ],
    tags: ["@smoke", "@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"],
  },
  {
    locale: "ru",
    lang: "Русский",
    localization: "Общие",
    characterSet: /[Ѐ-ӿ]/,
    translatedLabels: [
      { row: "language", text: "Язык" },
      { row: "currency", text: "Предпочтительная валюта" },
      { row: "dateFormat", text: "Формат даты" },
    ],
    tags: ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"],
  },
  {
    locale: "ja",
    lang: "日本語",
    localization: "一般",
    characterSet: /[一-鿿]/,
    translatedLabels: [
      { row: "language", text: "表示言語" },
      { row: "currency", text: "優先する通貨" },
      { row: "dateFormat", text: "日付形式" },
    ],
    tags: ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"],
  },
];

describe("Settings", () => {
  before(async () => {
    await InitializationManager.initialize({
      speculosApp: AppInfos.ETHEREUM,
      cliCommands: [liveDataCommand(Account.ETH_1)],
    });
    await pages.mainNavigation.waitForWallet40Ready();
    await pages.mainNavigation.navigateToSettings();
    await pages.settings.navigateToGeneralSettings();
  });

  for (const l10n of langButtonText) {
    const shouldSkip = isSmokeRun() && !l10n.tags.includes("@smoke");

    (shouldSkip ? it.skip : it)(`Change app language - ${l10n.lang}`, async () => {
      await setTeamOwner(Team.WALLET_XP);
      await addTmsLinks(["B2CQA-2344"]);
      await addTestTags(l10n.tags);

      await pages.settingsGeneral.navigateToLanguageSelect();
      await pages.settingsGeneral.selectLanguage(l10n.locale);
      if (isFeatureEnabled("newSettings")) {
        const labels = newSettingsLabels(l10n.locale);
        await pages.newSettings.expectLocalizedText(labels.section);
        await pages.newSettings.expectGeneralOption("language", labels.language);
        await pages.newSettings.expectGeneralOption("currency", labels.currency);
        await pages.newSettings.expectGeneralOption("dateFormat", labels.dateFormat);
        return;
      }
      await pages.settingsGeneral.expectLocalizedText(l10n.localization);
      await pages.settingsGeneral.expectCharacterSet("currency", l10n.characterSet);
      for (const label of l10n.translatedLabels) {
        await pages.settingsGeneral.expectTranslatedRow({
          row: label.row,
          expectedText: label.text,
        });
      }
    });
  }
});
