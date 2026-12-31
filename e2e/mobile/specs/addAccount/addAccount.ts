import { Currency, CurrencyType } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { describeIfNanoSSupports } from "@e2e/helpers/commonHelpers";
import { FF_LEDGER_SYNC_DISABLED } from "@e2e/utils/featureFlagUtils";
import type { PartialFeatures } from "@shared/feature-flags";
import { overrideLiveConfig } from "@e2e/bridge/server";
import type { TestMetaOptions } from "@e2e/models/testOptions";

const CURRENCY_FEATURE_FLAGS = new Map<string, PartialFeatures>([
  [Currency.BABY.id, { currencyBabylon: { enabled: true } }],
]);

const PRUNED_HISTORY_CURRENCIES = new Set([Currency.BABY.id]);

type AddAccountTestOptions = TestMetaOptions & {
  currency: CurrencyType;
  /** Live config keys applied before the app init. */
  liveConfigOverrides?: Record<string, unknown>;
};

export function runAddAccountTest(options: AddAccountTestOptions) {
  const { currency, tmsLinks, tags, liveConfigOverrides } = options;
  describeIfNanoSSupports(currency.id)("Add account", () => {
    beforeAll(async () => {
      if (liveConfigOverrides) await overrideLiveConfig(liveConfigOverrides);
      await app.init({
        speculosApp: currency.speculosApp,
        featureFlags: { ...CURRENCY_FEATURE_FLAGS.get(currency.id), ...FF_LEDGER_SYNC_DISABLED },
      });
      await app.mainNavigation.waitForWallet40Ready();
    });

    setTeamOwner(coinTeamOwner(currency.id), { folder: TestFolder.ACCOUNTS });
    tmsLinks.forEach(link => $TmsLink(link));
    tags.forEach(tag => $Tag(tag));
    it(`[${currency.testLabel}] - Add account`, async () => {
      await app.portfolio.addAccount();
      await app.modularDrawer.selectCurrency(currency);
      await app.modularDrawer.selectNetworkIfAsked(currency.name);

      const accountId = await app.addAccount.addAccountAtIndex({
        currencyName: `${currency.accountNameOverride ?? currency.name} 1`,
        currencyId: currency.id,
        index: 0,
      });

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
