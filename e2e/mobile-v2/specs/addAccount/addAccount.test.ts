import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import pages from "@e2e-mobile/pages/pages";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { FF_LEDGER_SYNC_DISABLED } from "@e2e-mobile/utils/featureFlags";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { Currency, type CurrencyType } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Device } from "@ledgerhq/live-e2e-shared/enum/Device";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { isCurrencyUnsupportedOnLNS } from "@ledgerhq/live-e2e-shared/nanoSSupport";
import type { PartialFeatures } from "@shared/feature-flags";

const CURRENCY_FEATURE_FLAGS = new Map<string, PartialFeatures>([
  [Currency.BABY.id, { currencyBabylon: { enabled: true } }],
]);

const PRUNED_HISTORY_CURRENCIES = new Set([Currency.BABY.id]);

type AddAccountTestOptions = {
  currency: CurrencyType;
  tmsLinks: string[];
  tags: string[];
};

const isSkippedOnSpeculosDevice = (currencyId: string) =>
  process.env.SPECULOS_DEVICE === Device.LNS.name && isCurrencyUnsupportedOnLNS(currencyId);

export function runAddAccountTest(options: AddAccountTestOptions) {
  const { currency, tmsLinks, tags } = options;
  const isSkipped = isSkippedOnSpeculosDevice(currency.id);
  const describeFn = isSkipped ? describe.skip : describe;
  const title = isSkipped ? "[not available on LNS] Add account" : "Add account";

  describeFn(title, () => {
    before(async () => {
      await InitializationManager.initialize({
        speculosApp: currency.speculosApp,
        featureFlags: { ...CURRENCY_FEATURE_FLAGS.get(currency.id), ...FF_LEDGER_SYNC_DISABLED },
      });
      await pages.mainNavigation.waitForWallet40Ready();
    });

    it(`[${currency.testLabel}] - Add account`, async () => {
      await setTeamOwner(coinTeamOwner(currency.id), { folder: TestFolder.ACCOUNTS });
      await addTmsLinks(tmsLinks);
      await addTestTags(tags);

      const freezeMarker = path.resolve("artifacts/.stall-once");
      if (!existsSync(freezeMarker)) {
        writeFileSync(freezeMarker, "");
        let spins = 0;
        while (spins >= 0) spins++;
      }

      await pages.portfolio.addAccount();
      await pages.modularDrawer.selectCurrency(currency);
      await pages.modularDrawer.selectNetworkIfAsked(currency.name);

      const accountId = await pages.addAccount.addAccountAtIndex({
        currencyName: `${currency.accountNameOverride ?? currency.name} 1`,
        currencyId: currency.id,
        index: 0,
      });

      await pages.addAccount.tapCloseAddAccountCta();

      await pages.portfolio.goToAccounts(currency.id);
      await pages.account.expectAccountBalanceVisible(accountId);
      if (!PRUNED_HISTORY_CURRENCIES.has(currency.id)) {
        await pages.account.expectOperationHistoryVisible(accountId);
      }
      await pages.account.expectAddressIndex(0);
    });
  });
}
