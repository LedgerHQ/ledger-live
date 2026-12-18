import type {
  AccountContext,
  AccountData,
  AccountDescriptor,
  AccountModuleApi,
  AccountOperation,
  CraftedAccountTransaction,
  JsonOperation,
  JsonValue,
  ReadBatchFailures,
  Versioned,
} from "@ledgerhq/account-module-framework";
import {
  createMemoryHistoryStore,
  createMemoryStateStore,
  fromJsonOperation,
  toJsonOperation,
} from "@ledgerhq/account-module-framework";
import {
  createSingleAddressAccountModule,
  type SingleAddressAccountTypes,
  type SingleAddressCoinModule,
} from "@ledgerhq/account-module-single-address";
import { createUtxoAccountModule, type UtxoCoinModuleApi } from "@ledgerhq/account-module-utxo";
import { withDefaults } from "@ledgerhq/coin-module-framework/api/index";
import bs58 from "bs58";
import type { Account, AccountModuleRecord } from "@ledgerhq/types-live";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { getCoinModuleApi } from "../api";
import { loadUtxoCoinModuleForFamily } from "../../../coin-modules/registry";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import { buildContext } from "../api/context";
import { a4OptionsOf } from "./a4";
import { accountUUIDOf, getSharedAccountModuleHost } from "./shared";

type MemoryAccountData = AccountData<JsonValue> & {
  state: ReturnType<typeof createMemoryStateStore<JsonValue>>;
  history: ReturnType<typeof createMemoryHistoryStore>;
};

type AccountDataEntry = { data: MemoryAccountData; record: AccountModuleRecord | undefined };

const accountDataByKey = new Map<string, AccountDataEntry>();
const utxoModulesByCurrency = new Map<string, Promise<AccountModuleApi<any>>>();
// Keyed by A4 base URL too: a network moved to another A4 environment needs a module of its own.
const modulesByCoinModule = new WeakMap<
  object,
  WeakMap<object, Map<string, AccountModuleApi<any>>>
>();

// A BIP-32 extended key is 78 bytes and a 4-byte checksum, in base58.
function isExtendedPublicKey(key: string): boolean {
  try {
    return bs58.decode(key).length === 82;
  } catch {
    return false;
  }
}

/**
 * A bitcoin-family account keyed on its extended public key goes to the UTXO account module.
 * One keyed on a single address (its `xpub` then holds the public key) stays on the single-address
 * module.
 */
export function isUtxoAccount(currency: CryptoCurrency, xpub: string | undefined): boolean {
  return currency.family === "bitcoin" && xpub !== undefined && isExtendedPublicKey(xpub);
}

/**
 * The context of an account module. The UTXO coin module reads its network from its config
 * (`network`, as wallet-btc names it), which Ledger Live's currency config does not carry: for the
 * currencies it serves, it is the currency id. A configured `network` wins.
 */
export function accountModuleContext(currencyId: string, utxo: boolean): AccountContext {
  const context = buildContext(currencyId);
  if (!utxo) return context;
  return {
    ...context,
    config: async (id?: string) => ({ network: id ?? currencyId, ...(await context.config(id)) }),
  } as AccountContext;
}

async function createUtxoModule(
  currency: CryptoCurrency,
  a4: ReturnType<typeof a4OptionsOf>,
): Promise<AccountModuleApi<any>> {
  const createUtxoCoinModule = await loadUtxoCoinModuleForFamily(currency.family);
  if (!createUtxoCoinModule) {
    throw new Error(`no UTXO coin module for the ${currency.family} family`);
  }
  return createUtxoAccountModule(
    withDefaults(createUtxoCoinModule() as never) as unknown as UtxoCoinModuleApi,
    a4 ? { a4 } : {},
  );
}

export async function getAccountModule(
  currency: CryptoCurrency,
  kind: string,
  bridgeApi: Pick<BridgeApi, "stakingSupported" | "balanceOptions">,
  utxo: boolean,
): Promise<AccountModuleApi<any>> {
  const shared = getSharedAccountModuleHost();
  const servedByShared = utxo || (kind === "local" && currency.family !== "bitcoin");
  if (shared && servedByShared) {
    const binding = await shared.getAccountModule(currency.id);
    if (binding) return binding.module as AccountModuleApi<any>;
  }
  const a4 = a4OptionsOf(currency.id);
  const a4Key = a4?.baseUrl ?? "";
  if (utxo) {
    const key = `${currency.id}|${a4Key}`;
    let module = utxoModulesByCurrency.get(key);
    if (!module) {
      module = createUtxoModule(currency, a4);
      // A failed load is not cached: the next sync tries again.
      module.catch(() => utxoModulesByCurrency.delete(key));
      utxoModulesByCurrency.set(key, module);
    }
    return module;
  }
  const coinModule = await getCoinModuleApi(currency.id, kind);
  let byBridgeApi = modulesByCoinModule.get(coinModule);
  if (!byBridgeApi) {
    byBridgeApi = new WeakMap();
    modulesByCoinModule.set(coinModule, byBridgeApi);
  }
  let byA4 = byBridgeApi.get(bridgeApi);
  if (!byA4) {
    byA4 = new Map();
    byBridgeApi.set(bridgeApi, byA4);
  }
  let module = byA4.get(a4Key);
  if (!module) {
    module = createSingleAddressAccountModule(coinModule as unknown as SingleAddressCoinModule, {
      includeStakes: bridgeApi.stakingSupported === true,
      ...(bridgeApi.balanceOptions ? { balanceOptions: bridgeApi.balanceOptions } : {}),
      ...(a4 ? { a4 } : {}),
    }) as AccountModuleApi<SingleAddressAccountTypes>;
    byA4.set(a4Key, module);
  }
  return module;
}

export type DescriptorSource = {
  currencyId: string;
  index: number;
  key: string;
  derivationPath: string;
};

/** The network of a module descriptor is the currency's CAL network id, the currency id itself. */
export function descriptorOf(source: DescriptorSource): AccountDescriptor {
  return {
    network: source.currencyId,
    index: source.index,
    key: source.key,
    derivationPath: source.derivationPath,
  };
}

export function accountLevelPath(addressPath: string): string {
  return addressPath.split("/").slice(0, 3).join("/");
}

export function descriptorOfAccount(account: Account): AccountDescriptor {
  if (account.xpub && isUtxoAccount(account.currency, account.xpub)) {
    return descriptorOf({
      currencyId: account.currency.id,
      index: account.index,
      key: account.xpub,
      derivationPath: accountLevelPath(account.freshAddressPath),
    });
  }
  return descriptorOf({
    currencyId: account.currency.id,
    index: account.index,
    key: account.freshAddress,
    derivationPath: account.freshAddressPath,
  });
}

function storageKey(descriptor: AccountDescriptor): string {
  return `account-module:${descriptor.network}:${descriptor.derivationPath}:${descriptor.key}`;
}

export type ModuleAccountData = AccountData<JsonValue>;

/** With the app's host, the account's stores are the host's: a record only seeds them, for an account the stores have never held. */
export async function getAccountData(
  descriptor: AccountDescriptor,
  record?: AccountModuleRecord,
  accountUUID?: string,
): Promise<ModuleAccountData> {
  const stores = accountUUID ? getSharedAccountModuleHost()?.storesOf?.(accountUUID) : undefined;
  if (stores) {
    if (record?.state && (await stores.state.get()) === undefined) {
      await stores.state.put(record.state as Versioned<JsonValue>);
      await stores.history.upsert((record.history as JsonOperation[]).map(fromJsonOperation));
    }
    return { descriptor, state: stores.state, history: stores.history };
  }
  const key = storageKey(descriptor);
  const entry = accountDataByKey.get(key);
  if (entry && record && entry.record === record) return entry.data;
  const data: MemoryAccountData = {
    descriptor,
    state: createMemoryStateStore(record?.state as Versioned<JsonValue> | undefined),
    history: createMemoryHistoryStore(
      ((record?.history ?? []) as JsonOperation[]).map(fromJsonOperation),
    ),
  };
  accountDataByKey.set(key, { data, record });
  return data;
}

export async function listAllOperations(data: ModuleAccountData): Promise<AccountOperation[]> {
  const operations: AccountOperation[] = [];
  let cursor: string | undefined;
  do {
    const page = await data.history.list(cursor ? { cursor } : undefined);
    operations.push(...page.items);
    cursor = page.next;
  } while (cursor);
  return operations;
}

/** A copy of the account's stores, for the `Account` to carry across restarts: never read back over the stores. */
export async function exportAccountData(data: ModuleAccountData): Promise<AccountModuleRecord> {
  const record = {
    state: await data.state.get(),
    history: (await listAllOperations(data)).map(toJsonOperation),
  };
  const key = storageKey(data.descriptor);
  const entry = accountDataByKey.get(key);
  if (entry?.data === data) accountDataByKey.set(key, { data: entry.data, record });
  return record;
}

/** Runs a task under the host's lock of the account, so it never interleaves with the account data source. */
export function underAccountLock<T>(
  accountUUID: string | undefined,
  task: () => Promise<T>,
): Promise<T> {
  const lock = getSharedAccountModuleHost()?.lock;
  return lock && accountUUID ? lock.run(accountUUID, task) : task();
}

export function throwFirstFailure(read: { failures?: ReadBatchFailures }): void {
  const failure = Object.values(read.failures ?? {}).find(Boolean);
  if (failure) throw failure.error;
}

export type BoundAccountModule = {
  module: AccountModuleApi<any>;
  context: AccountContext;
  data: ModuleAccountData;
  /** Runs a task under the host's lock of this account. */
  locked: <T>(task: () => Promise<T>) => Promise<T>;
};

export async function bindAccountModule(
  account: Account,
  kind: string,
  bridgeApi: Pick<BridgeApi, "stakingSupported" | "balanceOptions">,
): Promise<BoundAccountModule> {
  const utxo = isUtxoAccount(account.currency, account.xpub);
  const module = await getAccountModule(account.currency, kind, bridgeApi, utxo);
  const context = accountModuleContext(account.currency.id, utxo);
  const accountUUID = accountUUIDOf(account);
  const data = await getAccountData(
    descriptorOfAccount(account),
    account.accountModule,
    accountUUID,
  );
  await underAccountLock(accountUUID, async () => {
    if ((await data.state.get()) !== undefined) return;
    throwFirstFailure(await module.readBatch(context, data, { balances: true }, { refresh: true }));
  });
  return { module, context, data, locked: task => underAccountLock(accountUUID, task) };
}

const craftedBySignature = new Map<string, CraftedAccountTransaction>();

export function rememberCrafted(signature: string, crafted: CraftedAccountTransaction): void {
  craftedBySignature.set(signature, crafted);
}

export function takeCrafted(signature: string): CraftedAccountTransaction | undefined {
  const crafted = craftedBySignature.get(signature);
  craftedBySignature.delete(signature);
  return crafted;
}
