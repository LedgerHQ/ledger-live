import { firstValueFrom, reduce } from "rxjs";
import type { AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import {
  createFrameworkSigner,
  type CasperFrameworkSigner,
} from "@ledgerhq/live-common/families/casper/frameworkSigner";
import type { CasperAccount } from "@ledgerhq/live-common/families/casper/types";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import { casperGetAddress } from "@ledgerhq/live-common/families/casper/signer";
import { getCoinFrameworkCurrencyBridge } from "@ledgerhq/live-common/bridge/generic-coin-framework/currencyBridge";
import { getCoinFrameworkAccountBridge } from "@ledgerhq/live-common/bridge/generic-coin-framework/accountBridge";
import type { GenericTransaction } from "@ledgerhq/live-common/bridge/generic-coin-framework/types";
import { registerCoinModules } from "@ledgerhq/live-common/coin-modules/registry";
import { coinModuleLoaders } from "@ledgerhq/live-common/coin-modules/loaders";
import { scenarioCoinConfig } from "./fixtures";
import { buildCasperSigner } from "./signer";

registerCoinModules(coinModuleLoaders);

export async function getBridges(pemByPath: Record<string, string>): Promise<{
  currencyBridge: CurrencyBridge;
  accountBridge: AccountBridge<GenericTransaction>;
}> {
  LiveConfig.setConfig({
    config_currency_casper: { type: "object", default: scenarioCoinConfig },
  });

  const signer = createFrameworkSigner(buildCasperSigner(pemByPath));
  const context: SignerContext<CasperFrameworkSigner> = (_, fn) => fn(signer);
  const getAddress = casperGetAddress(context);

  return {
    currencyBridge: await getCoinFrameworkCurrencyBridge("casper", "local", {
      context,
      getAddress,
    }),
    accountBridge: await getCoinFrameworkAccountBridge("casper", "local", { context, getAddress }),
  };
}

export const syncAccount = (
  bridge: AccountBridge<GenericTransaction>,
  account: CasperAccount,
): Promise<CasperAccount> =>
  firstValueFrom(
    bridge.sync(account, { paginationConfig: {} }).pipe(reduce((acc, f) => f(acc), account)),
  );
