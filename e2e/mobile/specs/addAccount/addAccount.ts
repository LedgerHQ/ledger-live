import { Currency, CurrencyType } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { describeIfNanoSSupports } from "@e2e/helpers/commonHelpers";
import {
  FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
  FF_LEDGER_SYNC_DISABLED,
} from "@e2e/utils/featureFlagUtils";
import type { PartialFeatures } from "@shared/feature-flags";
import type { TestMetaOptions } from "@e2e/models/testOptions";

const CURRENCY_FEATURE_FLAGS = new Map<string, PartialFeatures>([
  [Currency.BABY.id, { currencyBabylon: { enabled: true } }],
  [Currency.ALEO.id, { currencyAleo: { enabled: true } }],
]);

const PRUNED_HISTORY_CURRENCIES = new Set([Currency.BABY.id]);

type AddAccountTestOptions = TestMetaOptions & { currency: CurrencyType };

type AddAccountScenario = {
  titleSuffix: string;
  featureFlags: PartialFeatures;
  runsOnExecutor?: boolean;
  /** Goes from the network selection to the success screen, and returns the added account id. */
  addFirstAccount: (currency: CurrencyType) => Promise<string>;
};

const firstAccountOf = (currency: CurrencyType) => ({
  currencyName: `${currency.accountNameOverride ?? currency.name} 1`,
  currencyId: currency.id,
  index: 0,
});

async function addOnLegacyFlow(currency: CurrencyType) {
  return app.addAccount.addAccountAtIndex(firstAccountOf(currency));
}

async function addOnExecutor(currency: CurrencyType) {
  await app.addAccountFlow.waitForAccountsReady();
  await app.addAccountFlow.confirmSelection();
  await app.addAccountFlow.waitForAccountsAdded();
  await app.addAccountFlow.enableSynchronization();
  return app.addAccount.expectAccountDiscovery(firstAccountOf(currency));
}

async function addOnlyFirstOnExecutor(currency: CurrencyType) {
  await app.addAccountFlow.waitForAccountsReady();
  await app.addAccountFlow.selectOnlyFirstAccount();
  await app.addAccountFlow.confirmSelection();
  await app.addAccountFlow.waitForAccountsAdded();
  await app.addAccountFlow.enableSynchronization();
  const accountId = await app.addAccount.expectAccountDiscovery(firstAccountOf(currency));
  await app.addAccount.expectAddedAccountsCount(1);
  return accountId;
}

async function addOnExecutorWithViewKey(currency: CurrencyType) {
  await app.addAccount.allowAleoViewKey();
  await app.addAccountFlow.waitForAccountsReady();
  // Each selected account needs its own approval on the device.
  await app.addAccountFlow.selectOnlyFirstAccount();
  await app.addAccountFlow.confirmSelection();
  await app.addAccountFlow.waitForViewKeyApproval();
  await app.speculos.shareViewKey();
  await app.addAccountFlow.waitForAccountsAdded();
  await app.addAccountFlow.enableSynchronization();
  const accountId = await app.addAccount.expectAccountDiscovery(firstAccountOf(currency));
  await app.addAccount.expectAddedAccountsCount(1);
  return accountId;
}

function runAddAccountScenario(options: AddAccountTestOptions, scenario: AddAccountScenario) {
  const { currency, tmsLinks, tags } = options;
  const { titleSuffix, featureFlags, runsOnExecutor, addFirstAccount } = scenario;
  describeIfNanoSSupports(currency.id)(`Add account${titleSuffix}`, () => {
    beforeAll(async () => {
      await app.init({
        speculosApp: currency.speculosApp,
        featureFlags: {
          ...CURRENCY_FEATURE_FLAGS.get(currency.id),
          ...FF_LEDGER_SYNC_DISABLED,
          ...featureFlags,
        },
      });
      await app.mainNavigation.waitForWallet40Ready();
    });

    setTeamOwner(coinTeamOwner(currency.id), { folder: TestFolder.ACCOUNTS });
    tmsLinks.forEach(link => $TmsLink(link));
    tags.forEach(tag => $Tag(tag));
    it(`[${currency.testLabel}] - Add account${titleSuffix}`, async () => {
      await app.portfolio.addAccount();
      await app.modularDrawer.selectCurrency(currency);
      // The network tap starts the scan, whose animations never let Detox sync.
      if (runsOnExecutor) await app.addAccountFlow.disableSynchronization();
      await app.modularDrawer.selectNetworkIfAsked(currency.name);

      const accountId = await addFirstAccount(currency);

      await app.addAccount.tapCloseAddAccountCta();

      await app.portfolio.goToAccounts(currency.id);

      await app.assetAccountsPage.waitForAccountPageToLoad({
        assetName: currency.name,
        currencyId: currency.id,
        inCryptoAddressesList: true,
      });
      await app.common.goToAccount({ accountId, currencyId: currency.id });
      await app.account.expectAccountBalanceVisible(accountId);
      if (!PRUNED_HISTORY_CURRENCIES.has(currency.id)) {
        await app.account.expectOperationHistoryVisible(accountId);
      }
      await app.account.expectAddressIndex(0);
    });
  });
}

export function runAddAccountTest(options: AddAccountTestOptions) {
  runAddAccountScenario(options, {
    titleSuffix: "",
    featureFlags: {},
    addFirstAccount: addOnLegacyFlow,
  });
}

export function runAddAccountDeviceIntentTest(options: AddAccountTestOptions) {
  runAddAccountScenario(options, {
    titleSuffix: " - Device Intent",
    featureFlags: FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
    runsOnExecutor: true,
    addFirstAccount: addOnExecutor,
  });
}

export function runAddSingleAccountDeviceIntentTest(options: AddAccountTestOptions) {
  runAddAccountScenario(options, {
    titleSuffix: " - Device Intent",
    featureFlags: FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
    runsOnExecutor: true,
    addFirstAccount: addOnlyFirstOnExecutor,
  });
}

export function runAddAccountViewKeyDeviceIntentTest(options: AddAccountTestOptions) {
  runAddAccountScenario(options, {
    titleSuffix: " - Device Intent",
    featureFlags: FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
    runsOnExecutor: true,
    addFirstAccount: addOnExecutorWithViewKey,
  });
}

export function runAddAccountLegacyOnlyTest(options: AddAccountTestOptions) {
  runAddAccountScenario(options, {
    titleSuffix: " - legacy flow with Device Intent on",
    featureFlags: FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
    addFirstAccount: addOnLegacyFlow,
  });
}
