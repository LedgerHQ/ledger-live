import type {
  AccountContext,
  AccountData,
  AccountDescriptor,
  AccountModuleApi,
  AccountOperation,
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
  createBaseAccountModule,
  type BaseAccountTypes,
  type BaseAccountCoinModule,
} from "@ledgerhq/account-module-base";
import {
  createHoldingsAccountModule,
  type HoldingsCoinModuleApi,
} from "@ledgerhq/account-module-holdings";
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
import { moduleHistoryOf, withHistoryChanges, type HistoryChanges } from "./legacyHistory";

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
  return createHoldingsAccountModule(
    withDefaults(createUtxoCoinModule() as never) as unknown as HoldingsCoinModuleApi,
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
    module = createBaseAccountModule(coinModule as unknown as BaseAccountCoinModule, {
      includeStakes: bridgeApi.stakingSupported === true,
      ...(bridgeApi.balanceOptions ? { balanceOptions: bridgeApi.balanceOptions } : {}),
      ...(a4 ? { a4 } : {}),
    }) as AccountModuleApi<BaseAccountTypes>;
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

export type ModuleAccountData = AccountData<JsonValue> & {
  /** What the module wrote to the history since these stores were handed out. */
  changes: () => HistoryChanges;
};

/** The account module data an account stores: its state, and the history its operation rows hold. */
export type StoredModuleData = {
  state?: Versioned<JsonValue>;
  operations: AccountOperation[];
};

/**
 * The module data of a stored account: its state, its history read from its operation rows, and
 * the operations no row holds (inputs reserved for a transaction being signed).
 */
export function storedModuleDataOf(account: Account, address: string): StoredModuleData {
  const record = account.accountModule;
  return {
    state: record?.state as Versioned<JsonValue> | undefined,
    operations: [
      ...moduleHistoryOf(account, address),
      ...((record?.reservations ?? []) as JsonOperation[]).map(fromJsonOperation),
    ],
  };
}

/**
 * Stores of the account's own, seeded from what the `Account` stores. Not the host's, which the
 * account source reads: the stored history keeps only what the module reads back.
 */
export async function getAccountData(
  descriptor: AccountDescriptor,
  stored: StoredModuleData | undefined,
): Promise<ModuleAccountData> {
  const { store, changes } = withHistoryChanges(createMemoryHistoryStore(stored?.operations ?? []));
  return { descriptor, state: createMemoryStateStore(stored?.state), history: store, changes };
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

/**
 * What the `Account` carries across restarts besides its operation rows: the module state, and the
 * operations of no transaction, which no row can hold.
 */
export async function exportModuleState(data: ModuleAccountData): Promise<AccountModuleRecord> {
  const reservations = (await listAllOperations(data)).filter(op => op.hash === "");
  return {
    state: await data.state.get(),
    ...(reservations.length > 0 ? { reservations: reservations.map(toJsonOperation) } : {}),
  };
}

/** The chain height the module state was last synced at, when it records one. */
export function syncedHeightOf(record: AccountModuleRecord | undefined): number | undefined {
  const data = (record?.state as Versioned<JsonValue> | undefined)?.data;
  const height =
    data !== null && typeof data === "object" && !Array.isArray(data)
      ? data.syncedHeight
      : undefined;
  return typeof height === "number" && height > 0 ? height : undefined;
}

/**
 * The unspent outputs the stored module state of a UTXO account holds, read without a network
 * call: an account loaded from storage shows them before its first sync.
 */
export async function storedUtxosOf(account: Account): Promise<unknown[] | undefined> {
  const state = account.accountModule?.state as Versioned<JsonValue> | undefined;
  if (!state || !isUtxoAccount(account.currency, account.xpub)) return undefined;
  const module = await getAccountModule(account.currency, "local", {}, true);
  const data = await getAccountData(descriptorOfAccount(account), { state, operations: [] });
  const read = await module.readBatch(
    accountModuleContext(account.currency.id, true),
    data as never,
    { utxos: true },
  );
  return read.value.utxos;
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
  const descriptor = descriptorOfAccount(account);
  const data = await getAccountData(descriptor, storedModuleDataOf(account, descriptor.key));
  await underAccountLock(accountUUID, async () => {
    if ((await data.state.get()) !== undefined) return;
    throwFirstFailure(await module.readBatch(context, data, { balances: true }, { refresh: true }));
  });
  return { module, context, data, locked: task => underAccountLock(accountUUID, task) };
}
