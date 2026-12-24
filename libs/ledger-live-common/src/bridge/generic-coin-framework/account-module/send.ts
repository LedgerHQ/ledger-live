import {
  toJsonBalance,
  type AccountContext,
  type AccountModuleApi,
  type JsonValue,
  type Versioned,
} from "@ledgerhq/account-module-framework";
import { emptyState, versioned } from "@ledgerhq/account-module-base";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { Account, Xpub } from "@ledgerhq/types-live";
import { buildContext } from "../api/context";
import { extractBalances } from "../utils";
import { isListedAccountModuleCurrency } from "./config";
import {
  accountPathOf,
  createAccountData,
  getAccountModule,
  getUtxoAccountModule,
  isUtxoAccount,
  storedModuleDataOf,
  type ModuleAccountData,
} from "./host";

export type BoundAccountModule = {
  module: AccountModuleApi<any>;
  context: AccountContext;
  data: ModuleAccountData;
};

/** The account's balances as the module's state, with pending spends and staked funds locked. */
function spendableState(account: Account, bridgeApi: BridgeApi): Versioned<JsonValue> {
  const balances = extractBalances(
    account,
    bridgeApi.getAssetFromToken,
    bridgeApi.partitionsNativeBalance,
    bridgeApi.getHeldNativeAmount,
  );
  const spendable = balances.map(balance =>
    balance.stake ? { ...balance, locked: balance.value } : balance,
  );
  return versioned({ ...emptyState(), balances: spendable.map(toJsonBalance) });
}

async function bindSingleAddress(
  account: Account,
  kind: string,
  bridgeApi: BridgeApi,
): Promise<BoundAccountModule> {
  const { currency, index, freshAddress, freshAddressPath } = account;
  const { operations } = storedModuleDataOf(account, freshAddress);
  return {
    module: await getAccountModule(currency, kind, bridgeApi),
    context: buildContext(currency.id),
    data: createAccountData(
      { network: currency.id, index, key: freshAddress, derivationPath: freshAddressPath },
      { state: spendableState(account, bridgeApi), operations },
    ),
  };
}

async function bindUtxo(account: Account, xpub: Xpub): Promise<BoundAccountModule> {
  const { currency, index, freshAddressPath } = account;
  const module = await getUtxoAccountModule(currency);
  const context = buildContext(currency.id);
  const stored = storedModuleDataOf(account, xpub);
  const data = createAccountData(
    {
      network: currency.id,
      index,
      key: xpub,
      derivationPath: accountPathOf(freshAddressPath),
    },
    stored,
  );
  if (stored.state === undefined) {
    const read = await module.readBatch(
      context,
      data as never,
      { balances: true },
      { refresh: true },
    );
    if (read.failures?.balances) throw read.failures.balances.error;
  }
  return { module, context, data };
}

/** The account module of an account whose currency is listed, on a copy of the account's data. */
export async function accountModuleOf(
  account: Account,
  kind: string,
  bridgeApi: BridgeApi,
): Promise<BoundAccountModule | undefined> {
  if (!isListedAccountModuleCurrency(account.currency)) return undefined;
  return isUtxoAccount(account.currency, account.xpub)
    ? bindUtxo(account, account.xpub)
    : bindSingleAddress(account, kind, bridgeApi);
}
