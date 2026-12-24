import {
  toJsonBalance,
  type AccountContext,
  type AccountModuleApi,
  type AccountOperation,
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
import { spentOutpointsOf } from "./legacyHistory";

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
  return {
    module: await getUtxoAccountModule(currency),
    context: buildContext(currency.id),
    data: createAccountData(
      {
        network: currency.id,
        index,
        key: xpub,
        derivationPath: accountPathOf(freshAddressPath),
      },
      storedModuleDataOf(account, xpub),
    ),
  };
}

/** The account module of an account, on a copy of the account's data. Makes no network call. */
export async function bindAccountModule(
  account: Account,
  kind: string,
  bridgeApi: BridgeApi,
): Promise<BoundAccountModule> {
  return isUtxoAccount(account.currency, account.xpub)
    ? bindUtxo(account, account.xpub)
    : bindSingleAddress(account, kind, bridgeApi);
}

/** The account module of an account whose currency is listed, with a state to send from. */
export async function accountModuleOf(
  account: Account,
  kind: string,
  bridgeApi: BridgeApi,
): Promise<BoundAccountModule | undefined> {
  if (!isListedAccountModuleCurrency(account.currency)) return undefined;
  const bound = await bindAccountModule(account, kind, bridgeApi);
  const { module, context, data } = bound;
  if ((await data.state.get()) === undefined) {
    const read = await module.readBatch(context, data, { balances: true }, { refresh: true });
    if (read.failures?.balances) throw read.failures.balances.error;
  }
  return bound;
}

/** The derivation path of each output `operation` spends, in order. */
export async function inputPathsOf(
  { module, context, data }: BoundAccountModule,
  operation: AccountOperation,
): Promise<string[] | undefined> {
  const inputs = spentOutpointsOf(operation.details);
  if (!module.getHoldings || !inputs) return undefined;
  const { value: holdings } = await module.getHoldings(context, data);
  const paths = new Map<string, string>(
    holdings.map(({ txid, vout, derivationPath }) => [`${txid}-${vout}`, derivationPath]),
  );
  return inputs.map(input => {
    const path = paths.get(input);
    if (path === undefined) throw new Error(`No derivation path for input ${input}`);
    return path;
  });
}
