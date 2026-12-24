import type {
  AccountData,
  AccountDescriptor,
  AccountModuleApi,
  AccountOperation,
  JsonValue,
  Versioned,
} from "@ledgerhq/account-module-framework";
import {
  createMemoryHistoryStore,
  createMemoryStateStore,
} from "@ledgerhq/account-module-framework";
import {
  createBaseAccountModule,
  type BaseAccountCoinModule,
  type BaseAccountTypes,
} from "@ledgerhq/account-module-base";
import {
  createHoldingsAccountModule,
  type HoldingsAccountModuleApi,
  type HoldingsCoinModuleApi,
} from "@ledgerhq/account-module-holdings";
import type { CoinModuleApi } from "@ledgerhq/coin-module-framework/api/types";
import type { CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Account, AccountModuleRecord, Xpub } from "@ledgerhq/types-live";
import bs58 from "bs58";
import { loadUtxoCoinModuleForFamily } from "../../../coin-modules/registry";
import { getCoinModuleApi } from "../api";
import { withMetrics } from "../api/metrics";
import { a4OptionsOf } from "./a4";
import {
  isHistoryOfModule,
  moduleHistoryOf,
  withHistoryChanges,
  type HistoryChanges,
} from "./legacyHistory";

export type ModuleBridgeOptions = Pick<BridgeApi, "stakingSupported" | "balanceOptions">;

type SingleAddressModule = AccountModuleApi<BaseAccountTypes>;

const modulesByCoinModule = new WeakMap<object, WeakMap<object, SingleAddressModule>>();

export async function getAccountModule(
  currency: CryptoCurrency,
  kind: string,
  bridgeApi: ModuleBridgeOptions,
): Promise<SingleAddressModule> {
  const coinModule = await getCoinModuleApi(currency.id, kind);
  let modulesByBridgeApi = modulesByCoinModule.get(coinModule);
  if (!modulesByBridgeApi) {
    modulesByBridgeApi = new WeakMap();
    modulesByCoinModule.set(coinModule, modulesByBridgeApi);
  }
  let module = modulesByBridgeApi.get(bridgeApi);
  if (!module) {
    const a4 = a4OptionsOf(currency.id);
    module = createBaseAccountModule(coinModule as unknown as BaseAccountCoinModule, {
      includeStakes: bridgeApi.stakingSupported === true,
      ...(bridgeApi.balanceOptions ? { balanceOptions: bridgeApi.balanceOptions } : {}),
      ...(a4 ? { a4 } : {}),
    }) as SingleAddressModule;
    modulesByBridgeApi.set(bridgeApi, module);
  }
  return module;
}

const EXTENDED_PUBLIC_KEY_BYTES = 78;
const CHECKSUM_BYTES = 4;

function isExtendedPublicKey(key: string): boolean {
  try {
    return bs58.decode(key).length === EXTENDED_PUBLIC_KEY_BYTES + CHECKSUM_BYTES;
  } catch {
    return false;
  }
}

/** False for a bitcoin-family account keyed on one address, whose `xpub` holds a plain public key. */
export function isUtxoAccount(currency: CryptoCurrency, xpub: Xpub | undefined): xpub is Xpub {
  return currency.family === "bitcoin" && xpub !== undefined && isExtendedPublicKey(xpub);
}

export const accountPathOf = (addressPath: string) => addressPath.split("/").slice(0, 3).join("/");

function withUtxoMetrics(
  coinModule: HoldingsCoinModuleApi,
  { id: network, family }: CryptoCurrency,
): HoldingsCoinModuleApi {
  return withMetrics(coinModule as unknown as CoinModuleApi<CurrencyConfig>, {
    network,
    family,
  }) as unknown as HoldingsCoinModuleApi;
}

const utxoModulesByCoinModule = new WeakMap<
  HoldingsCoinModuleApi,
  Map<string, HoldingsAccountModuleApi>
>();

export async function getUtxoAccountModule(
  currency: CryptoCurrency,
): Promise<HoldingsAccountModuleApi> {
  const coinModule = await loadUtxoCoinModuleForFamily(currency.family);
  if (!coinModule) throw new Error(`No UTXO coin module for the ${currency.family} family`);
  let modulesByCurrency = utxoModulesByCoinModule.get(coinModule);
  if (!modulesByCurrency) {
    modulesByCurrency = new Map();
    utxoModulesByCoinModule.set(coinModule, modulesByCurrency);
  }
  let module = modulesByCurrency.get(currency.id);
  if (!module) {
    const a4 = a4OptionsOf(currency.id);
    module = createHoldingsAccountModule(withUtxoMetrics(coinModule, currency), a4 ? { a4 } : {});
    modulesByCurrency.set(currency.id, module);
  }
  return module;
}

export type ModuleAccountData = AccountData<JsonValue> & { changes: () => HistoryChanges };

export type StoredModuleData = {
  state?: Versioned<JsonValue>;
  operations: AccountOperation[];
};

export function storedModuleDataOf(account: Account, address: string): StoredModuleData {
  return {
    state: isHistoryOfModule(account)
      ? (account.accountModule?.state as Versioned<JsonValue> | undefined)
      : undefined,
    operations: moduleHistoryOf(account, address),
  };
}

export function createAccountData(
  descriptor: AccountDescriptor,
  stored: StoredModuleData | undefined,
): ModuleAccountData {
  const { store, changes } = withHistoryChanges(createMemoryHistoryStore(stored?.operations ?? []));
  return { descriptor, state: createMemoryStateStore(stored?.state), history: store, changes };
}

export async function exportModuleState(data: ModuleAccountData): Promise<AccountModuleRecord> {
  return { state: await data.state.get() };
}
