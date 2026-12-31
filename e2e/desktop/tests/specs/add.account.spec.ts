import { test } from "tests/fixtures/common";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { ownedBy } from "tests/utils/allureUtils";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { getModularSelector } from "tests/utils/modularSelectorUtils";
import { buildTags } from "tests/utils/tagsUtils";
import type { PartialFeatures } from "@shared/feature-flags";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import {
  FF_ADD_ACCOUNT_DEVICE_INTENT_DISABLED,
  FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
} from "tests/utils/featureFlagUtils";

type AddAccountTestCase = {
  readonly currency: Currency;
  readonly xrayTicket: string;
  readonly portfolioAssetName?: string;
  readonly featureFlags?: PartialFeatures;
};

const currencies: AddAccountTestCase[] = [
  {
    currency: Currency.BTC,
    xrayTicket: "B2CQA-2499, B2CQA-2644, B2CQA-2672, B2CQA-2073, B2CQA-786, B2CQA-7682",
  },
  { currency: Currency.ETH, xrayTicket: "B2CQA-2503, B2CQA-929, B2CQA-2645, B2CQA-2673" },
  { currency: Currency.ETC, xrayTicket: "B2CQA-2502, B2CQA-2646, B2CQA-2674" },
  { currency: Currency.XRP, xrayTicket: "B2CQA-2505, B2CQA-2647, B2CQA-2675" },
  {
    currency: Currency.DOT,
    xrayTicket: "B2CQA-2504, B2CQA-2648, B2CQA-2676",
    portfolioAssetName: Currency.DOT.name,
  },
  { currency: Currency.TRX, xrayTicket: "B2CQA-2508, B2CQA-2649, B2CQA-2677" },
  { currency: Currency.ADA, xrayTicket: "B2CQA-2500, B2CQA-2650, B2CQA-2678" },
  { currency: Currency.XLM, xrayTicket: "B2CQA-2506, B2CQA-2651, B2CQA-2679" },
  { currency: Currency.BCH, xrayTicket: "B2CQA-2498, B2CQA-2652, B2CQA-2680" },
  { currency: Currency.ALGO, xrayTicket: "B2CQA-2497, B2CQA-2653, B2CQA-2681" },
  { currency: Currency.ATOM, xrayTicket: "B2CQA-2501, B2CQA-2654, B2CQA-2682" },
  { currency: Currency.XTZ, xrayTicket: "B2CQA-2507, B2CQA-2655, B2CQA-2683" },
  { currency: Currency.SOL, xrayTicket: "B2CQA-2642, B2CQA-2656, B2CQA-2684" },
  { currency: Currency.GRAM, xrayTicket: "B2CQA-2643, B2CQA-2657, B2CQA-2685" },
  { currency: Currency.APT, xrayTicket: "B2CQA-3644, B2CQA-3645, B2CQA-3646" },
  {
    currency: Currency.BASE,
    xrayTicket: "B2CQA-4226, B2CQA-4227, B2CQA-4228",
    portfolioAssetName: Currency.ETH.name,
  },
  { currency: Currency.ZEC, xrayTicket: "B2CQA-4296, B2CQA-4297, B2CQA-4298" },
  {
    currency: Currency.BABY,
    xrayTicket: "B2CQA-6629",
    featureFlags: { currencyBabylon: { enabled: true } },
  },
];

const DEVICE_INTENT_CURRENCIES = new Set([
  Currency.BTC,
  Currency.ETH,
  Currency.SOL,
  Currency.ADA,
  Currency.DOT,
]);

const addAccountVariants = [
  ...currencies.map(testCase => ({
    ...testCase,
    titleSuffix: "",
    onDeviceIntent: false,
    deviceIntentFlag: FF_ADD_ACCOUNT_DEVICE_INTENT_DISABLED,
  })),
  ...currencies
    .filter(({ currency }) => DEVICE_INTENT_CURRENCIES.has(currency))
    .map(testCase => ({
      ...testCase,
      xrayTicket: "B2CQA-7683, B2CQA-7688",
      titleSuffix: " - Device Intent",
      onDeviceIntent: true,
      deviceIntentFlag: FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
    })),
];

for (const currency of addAccountVariants) {
  const owner = ownedBy(coinTeamOwner(currency.currency.id), { folder: TestFolder.ACCOUNTS });
  test.describe(`Add account${currency.titleSuffix}`, owner, () => {
    test.use({
      speculosApp: currency.currency.speculosApp,
      featureFlags: { ...currency.featureFlags, ...currency.deviceIntentFlag },
    });

    test(
      `[${currency.currency.testLabel}] - Add account${currency.titleSuffix}`,
      {
        tag: buildTags({
          currencyId: currency.currency.id,
          extraTags:
            currency.currency === Currency.ETH && !currency.onDeviceIntent ? ["@smoke"] : [],
        }),
        annotation: {
          type: "TMS",
          description: currency.xrayTicket,
        },
      },
      async ({ app, userdataFile }) => {
        const firstAccountName = `${currency.currency.accountNameOverride ?? currency.currency.name} 1`;

        await app.portfolio.expectPortfolioEmptyState();
        await app.portfolio.clickAddAccountButton();

        const selector = await getModularSelector(app, "ASSET");
        if (selector) {
          await selector.validateItems();
          await selector.selectAssetByTicker(currency.currency);
          await selector.selectNetwork(currency.currency);
          if (currency.onDeviceIntent) {
            await app.addAccountFlow.selectOnlyFirstAccount();
            await app.addAccountFlow.confirmSelection();
            await app.scanAccountsDrawer.expectSuccessStepVisibility();
          } else {
            await app.scanAccountsDrawer.expectLegacyScanVisible();
            await app.scanAccountsDrawer.selectFirstAccount();
          }
          await app.scanAccountsDrawer.clickCloseButton();
        } else {
          await app.addAccount.expectModalVisibility();
          await app.addAccount.selectCurrency(currency.currency);
          await app.addAccount.addAccounts();
          await app.addAccount.done();
        }

        await app.portfolio.checkOperationHistory();
        await app.portfolio.expectBalanceVisibility();
        await app.portfolio.assetsView.waitForAssetsToLoad();
        if (currency.portfolioAssetName) {
          await app.portfolio.assetsView.expectSingleAggregatedRow(
            "cryptos",
            currency.portfolioAssetName,
          );
        } else {
          await app.portfolio.assetsView.expectAssetVisibleInSection("cryptos", currency.currency);
        }
        await app.portfolio.cryptoAddressesBanner.expectBannerVisible();
        await app.portfolio.cryptoAddressesBanner.expectAddAccountCTANotVisible();
        await app.portfolio.expectAccountsPersistedInAppJson({
          userdataFile,
          minCount: 1,
          maxCount: currency.onDeviceIntent ? 1 : undefined,
          timeout: TIMEOUT.small,
        });

        await app.mainNavigation.openTargetFromMainNavigation("accounts");
        await app.accounts.navigateToAccountByName(firstAccountName);
        const operationStatus = await app.account.expectFundedAccountDetails(firstAccountName);
        await app.operationDrawer.expectDrawerInfos({
          accountName: firstAccountName,
          status: operationStatus,
        });
        await app.operationDrawer.closeDrawer();
        await app.account.expectAddressIndex(0);
        await app.account.expectShowMoreButton();
      },
    );
  });
}

const aleoVariants = [
  {
    titleSuffix: "",
    xrayTicket: "B2CQA-4450, B2CQA-4451, B2CQA-4452",
    onDeviceIntent: false,
    deviceIntentFlag: FF_ADD_ACCOUNT_DEVICE_INTENT_DISABLED,
  },
  {
    titleSuffix: " - Device Intent",
    xrayTicket: "B2CQA-7683, B2CQA-7688",
    onDeviceIntent: true,
    deviceIntentFlag: FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
  },
];

for (const variant of aleoVariants) {
  const owner = ownedBy(Team.BST, { folder: TestFolder.ACCOUNTS });
  test.describe(`Add account${variant.titleSuffix}`, owner, () => {
    test.use({
      speculosApp: Currency.ALEO.speculosApp,
      featureFlags: {
        // TODO: this can be removed once Aleo is released on production
        currencyAleo: {
          enabled: true,
        },
        ...variant.deviceIntentFlag,
      },
    });

    test(
      `[${Currency.ALEO.testLabel}] - Add account${variant.titleSuffix}`,
      {
        tag: buildTags({ currencyId: Currency.ALEO.id, skipLNS: true }),
        annotation: {
          type: "TMS",
          description: variant.xrayTicket,
        },
      },
      async ({ app, userdataFile }) => {
        const firstAccountName = `${Currency.ALEO.name} 1`;

        await app.portfolio.expectPortfolioEmptyState();
        await app.portfolio.clickAddAccountButton();

        const selector = await getModularSelector(app, "ASSET");
        if (!selector) {
          throw new Error("Expected modular selector for Aleo add-account flow");
        }

        await selector.validateItems();
        await selector.selectAssetByTicker(Currency.ALEO);
        await selector.selectNetwork(Currency.ALEO);
        await app.scanAccountsDrawer.expectViewKeyWarningVisibility();
        await app.scanAccountsDrawer.clickAllowButton();
        if (variant.onDeviceIntent) {
          await app.addAccountFlow.selectOnlyFirstAccount();
          await app.addAccountFlow.confirmSelection();
        } else {
          await app.scanAccountsDrawer.selectFirstAccountAndGoToViewKeyConfirmation();
        }
        await app.speculos.shareViewKey();
        await app.scanAccountsDrawer.expectSuccessStepVisibility();
        await app.scanAccountsDrawer.clickCloseButton();

        await app.portfolio.checkOperationHistory();
        await app.portfolio.expectBalanceVisibility();
        await app.portfolio.expectAccountsPersistedInAppJson({
          userdataFile,
          minCount: 1,
          maxCount: variant.onDeviceIntent ? 1 : undefined,
          timeout: TIMEOUT.small,
        });

        await app.mainNavigation.openTargetFromMainNavigation("accounts");
        await app.accounts.navigateToAccountByName(firstAccountName);
        const operationStatus = await app.account.expectFundedAccountDetails(firstAccountName);
        await app.operationDrawer.expectDrawerInfos({
          accountName: firstAccountName,
          status: operationStatus,
        });
        await app.operationDrawer.closeDrawer();
        await app.account.expectAddressIndex(0);
        await app.account.expectShowMoreButton();
      },
    );
  });
}

test.describe(
  "Add account - Device Intent",
  ownedBy(coinTeamOwner(Currency.HBAR.id), { folder: TestFolder.ACCOUNTS }),
  () => {
    test.use({
      speculosApp: Currency.HBAR.speculosApp,
      featureFlags: FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
    });

    test(
      `[${Currency.HBAR.testLabel}] - Add account - legacy flow with Device Intent on`,
      {
        tag: buildTags({ currencyId: Currency.HBAR.id }),
        annotation: { type: "TMS", description: "B2CQA-7685" },
      },
      async ({ app, userdataFile }) => {
        await app.portfolio.expectPortfolioEmptyState();
        await app.portfolio.clickAddAccountButton();

        const selector = await getModularSelector(app, "ASSET");
        if (!selector) {
          throw new Error("Expected modular selector for Hedera add-account flow");
        }

        await selector.validateItems();
        await selector.selectAssetByTicker(Currency.HBAR);
        await selector.selectNetwork(Currency.HBAR);
        await app.scanAccountsDrawer.expectLegacyScanVisible();
        await app.scanAccountsDrawer.selectFirstAccount();
        await app.scanAccountsDrawer.clickCloseButton();
        await app.portfolio.expectAccountsPersistedInAppJson({
          userdataFile,
          minCount: 1,
          timeout: TIMEOUT.small,
        });
      },
    );
  },
);

test.describe(
  "Add account - Device Intent",
  ownedBy(coinTeamOwner(Currency.CCD_TESTNET.id), { folder: TestFolder.ACCOUNTS }),
  () => {
    test.use({
      speculosApp: Currency.CCD_TESTNET.speculosApp,
      settings: { shareAnalytics: false, hasSeenAnalyticsOptInPrompt: true, developerMode: true },
      featureFlags: {
        currencyConcordiumTestnet: { enabled: true },
        ...FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
      },
    });

    test(
      `[${Currency.CCD_TESTNET.testLabel}] - Add account - onboarding modal`,
      {
        tag: buildTags({ currencyId: Currency.CCD_TESTNET.id }),
        annotation: { type: "TMS", description: "B2CQA-7685" },
      },
      async ({ app }) => {
        await app.portfolio.expectPortfolioEmptyState();
        await app.portfolio.clickAddAccountButton();

        const selector = await getModularSelector(app, "ASSET");
        if (!selector) {
          throw new Error("Expected modular selector for Concordium add-account flow");
        }

        await selector.validateItems();
        await selector.selectAssetByTicker(Currency.CCD_TESTNET, "tCCD");
        await selector.selectNetwork(Currency.CCD_TESTNET);
        await app.addAccountFlow.expectAccountsReady();
        await app.addAccountFlow.confirmSelection();
        await app.addAccount.expectConcordiumOnboardingVisible();
      },
    );
  },
);
