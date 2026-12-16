import { writeFile } from "fs/promises";
import * as path from "path";
import { test } from "tests/fixtures/common";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { Account, TokenAccount } from "@ledgerhq/live-e2e-shared/enum/Account";
import { waitForIdentitiesInAppJson } from "tests/utils/userdata";
import { DEVICE_TAGS } from "tests/utils/tagsUtils";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { liveDataOnEachApp } from "tests/utils/cliFixtureUtils";
import { isNewSettingsEnabled } from "tests/utils/featureFlagUtils";
import { newSettingsLabels } from "tests/utils/newSettingsUtils";

test.describe("Settings", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    userdata: "erc20-0-balance",
  });

  test(
    `[${TokenAccount.ETH_USDT_1.currency.testLabel}] - Hide empty token accounts hides a zero-balance ERC20 token`,
    {
      tag: [...DEVICE_TAGS, "@ethereum", "@family-evm"],
      annotation: [{ type: "TMS", description: "B2CQA-817" }],
    },
    async ({ app }) => {
      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.showParentAccountTokens(Account.ETH_1.accountName);
      await app.accounts.verifyTokenVisibility(TokenAccount.ETH_USDT_1.currency);
      await app.accounts.expectTokenBalanceToBeNull(TokenAccount.ETH_USDT_1.currency);
      await app.mainNavigation.openSettings();
      await app.settings.goToAccountsTab();
      await app.settings.clickHideEmptyTokenAccountsToggle();
      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.verifyChildrenTokensAreNotVisible(
        Account.ETH_1.accountName,
        TokenAccount.ETH_USDT_1.currency,
      );
    },
  );
});

test.describe("Settings", () => {
  const account = Account.ETH_1;
  test.use({
    teamOwner: Team.WALLET_XP,
    cliCommands: [liveDataCommand(account)],
    speculosApp: account.currency.speculosApp,
    speculosForSetupOnly: true,
  });

  test(
    `[${account.currency.testLabel}] - Unlock the app with the correct password`,
    {
      tag: [...DEVICE_TAGS, "@ethereum", "@family-evm"],
      annotation: {
        type: "TMS",
        description: "B2CQA-2343, B2CQA-1763, B2CQA-826",
      },
    },
    async ({ app }) => {
      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.expectCryptoAccountRowVisible(account.accountName);
      const countBeforeLock = await app.accounts.countAccounts();
      await app.mainNavigation.openSettings();
      if (await isNewSettingsEnabled(app.getPage())) {
        await app.newSettings.goToSection("security");
        await app.newSettings.turnOnPassword("SpeculosPassword");
      } else {
        await app.password.toggle();
        await app.password.enablePassword({
          newPassword: "SpeculosPassword",
          confirmPassword: "SpeculosPassword",
        });
      }
      await app.settings.goToHelpTab();
      await app.settings.clearCache();
      await app.LockscreenPage.login("bad password");
      await app.LockscreenPage.checkInputErrorVisibility("visible");
      await app.LockscreenPage.login("SpeculosPassword");
      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.expectCryptoAccountRowVisible(account.accountName);
      const countAfterLock = await app.accounts.countAccounts();
      await app.accounts.compareAccountsCountFromJson(countBeforeLock, countAfterLock);
      await app.accounts.navigateToAccountByName(account.accountName);
    },
  );
});

test.describe("Settings", () => {
  const account = Account.BTC_NATIVE_SEGWIT_1;
  test.use({
    teamOwner: Team.WALLET_XP,
    cliCommands: [liveDataCommand(account)],
    speculosApp: account.currency.speculosApp,
    speculosForSetupOnly: true,
  });

  test(
    `[${account.currency.testLabel}] - Select a counter value to display amounts`,
    {
      tag: [...DEVICE_TAGS, "@bitcoin", "@family-bitcoin"],
      annotation: {
        type: "TMS",
        description: "B2CQA-804",
      },
    },
    async ({ app }) => {
      await app.mainNavigation.openSettings();
      await app.settings.changeCounterValue("euro");
      await app.settings.expectCounterValue("Euro - EUR");
      await app.mainNavigation.openTargetFromMainNavigation("home");

      await app.portfolio.expectTotalBalanceCounterValue("€");

      await app.portfolio.expectBalanceDiffCounterValue("%");

      await app.portfolio.expectAssetValueToBe(account.currency, "€");
      await app.portfolio.expectOperationCounterValue("€");
    },
  );
});

test.describe("Settings", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
  });

  test(
    "Access Ledger Support web link",
    {
      tag: [...DEVICE_TAGS],
      annotation: {
        type: "TMS",
        description: "B2CQA-820",
      },
    },
    async ({ app }) => {
      await app.mainNavigation.openSettings();
      await app.settings.goToHelpTab();

      await app.settings.expectLedgerSupportUrlToBeCorrect();
    },
  );
});

test.describe("Settings", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    cliCommandsOnApp: liveDataOnEachApp([Account.BTC_NATIVE_SEGWIT_1, Account.ETH_1]),
  });

  test(
    "Export logs and reset the app",
    {
      tag: [...DEVICE_TAGS, "@ethereum", "@family-evm"],
      annotation: {
        type: "TMS",
        description: "B2CQA-825, B2CQA-2074, B2CQA-821",
      },
    },
    async ({ app, userdataFile, userdataDestinationPath }) => {
      await app.mainNavigation.openSettings();
      await app.settings.goToHelpTab();
      await app.settings.checkViewUserDataButtonIsEnabled();
      await app.settings.exportLogsToArtifacts();

      const { userId: userIdBefore } = await waitForIdentitiesInAppJson(userdataFile);
      const staleAppJsonBackup = path.join(userdataDestinationPath, "app.json.123");
      await writeFile(staleAppJsonBackup, "stale");

      await app.settings.resetApp();
      if (await isNewSettingsEnabled(app.getPage())) {
        await app.newSettings.confirmHelpAction();
      } else {
        await app.settingsModal.checkResetModal();
        await app.settingsModal.clickOnConfirmButton();
      }
      await app.settingsModal.expectIdentitiesRegenerated({
        userdataFile,
        previousUserId: userIdBefore,
      });
      await app.settingsModal.expectStaleBackupRemoved(staleAppJsonBackup);
    },
  );
});

const languageTestData = [
  {
    lang: "Français",
    locale: "fr",
    generalTabLabel: "Général",
    characterSet: /[\u00C0-\u024F]/,
    languageLabel: "Langue d\u2019affichage",
    counterValueLabel: "Monnaie pr\u00e9f\u00e9r\u00e9e",
    themeLabel: "Mode",
  },
  {
    lang: "Русский",
    locale: "ru",
    generalTabLabel: "Общие",
    characterSet: /[\u0400-\u04FF]/,
    languageLabel: "Язык",
    counterValueLabel: "Предпочтительная валюта",
    themeLabel: "Тема оформления",
  },
  {
    lang: "日本語",
    locale: "ja",
    generalTabLabel: "一般",
    characterSet: /[\u4E00-\u9FFF]/,
    languageLabel: "表示言語",
    counterValueLabel: "優先する通貨",
    themeLabel: "テーマ",
  },
];

const themeTestData = [
  { label: "Light", colorScheme: "light" },
  { label: "Dark", colorScheme: "dark" },
] as const;

test.describe("Settings", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
  });

  test(
    "Change app theme and language",
    {
      tag: [...DEVICE_TAGS],
      annotation: { type: "TMS", description: "B2CQA-5432, B2CQA-2344" },
    },
    async ({ app }) => {
      await app.mainNavigation.openSettings();
      // Theme labels are localized, so the theme changes run before the language changes.
      for (const theme of themeTestData) {
        await app.settings.changeTheme(theme.label);
        await app.settings.expectThemeSelected(theme.label);
        await app.settings.expectAppColorScheme(theme.colorScheme);
      }

      for (const l10n of languageTestData) {
        await app.settings.changeLanguage(l10n.lang);
        await app.settings.expectLanguageSelected(l10n.lang);
        if (await isNewSettingsEnabled(app.getPage())) {
          await app.newSettings.expectGeneralLabels(newSettingsLabels(l10n.locale));
        } else {
          await app.settings.expectGeneralTabLabel(l10n.generalTabLabel);
          await app.settings.expectCounterValueRowCharacterSet(l10n.characterSet);
          await app.settings.expectLanguageRowTranslation(l10n.languageLabel);
          await app.settings.expectCounterValueRowTranslation(l10n.counterValueLabel);
          await app.settings.expectThemeRowTranslation(l10n.themeLabel);
        }
      }
    },
  );
});
