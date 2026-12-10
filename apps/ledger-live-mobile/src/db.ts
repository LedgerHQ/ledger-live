import { log } from "@ledgerhq/logs";
import BigNumber from "bignumber.js";
import { v4 as uuid } from "uuid";
import { atomicQueue } from "@ledgerhq/live-common/promise";
import type { Account, AccountRaw, PostOnboardingState } from "@ledgerhq/types-live";
import type {
  CounterValuesStateRaw,
  RateMapRaw,
  CounterValuesStatus,
} from "@domain/entity-market-countervalues";
import { StateDB, useDBRaw } from "@ledgerhq/live-common/hooks/useDBRaw";
import { useCallback } from "react";
import storage from "LLM/storage";
import asyncStorageWrapper from "LLM/storage/asyncStorageWrapper";
import { STORAGE_TYPE } from "LLM/storage/constants";
import { accountPrivateInfoStore } from "@features/platform-account-private-info";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  privateOperationMetadata,
  reconcileOperations,
  withoutReplacedOperations,
  type PrivateOperationMetadata,
} from "LLM/utils/familyAccountSlots";
import type { User } from "./types/store";
import type {
  MarketListConfigState,
  MarketBannerState,
  BleState,
  LargeMoverState,
  MarketState,
  ProtectState,
  SettingsState,
} from "./reducers/types";
import type { HistoryState } from "./reducers/history";
import type { LargeScreenUpsellModalState } from "@ledgerhq/live-engagement/largeScreenUpsellModal";
import type { PredictionsState } from "@domain/entity-predictions";
import {
  mapPersistedKnownDeviceToKnownDevice,
  type KnownDevicesState,
  type PersistedKnownDevicesState,
} from "./reducers/knownDevices";
import type { FeatureFlagsState } from "@shared/feature-flags";
import type { LiveConfigOverridesState } from "@shared/live-config-overrides";
import { TrustchainStore } from "@ledgerhq/ledger-key-ring-protocol/store";
import { ExportedWalletState } from "~/reducers/wallet";
import { type PersistedCAL } from "@domain/api-currency-token";
import type { PersistedIdentities } from "@domain/entity-client-identity";
import type { PayCardBalanceState } from "@features/flow-pay-balance/state";
import type { PayCardFeatureTourState } from "@features/flow-pay-feature-tour/state";
import type { ReceiveVerifyHintState } from "@features/flow-receive/state";
import type { PayCardLoginIntroState } from "@features/flow-pay-card-auth/state";
import type { PayCardOnboardingWidgetPersistedState } from "@features/flow-pay-card-widget/state";
import type { AccountAnalyticsIntroductionState } from "@features/flow-account-detail-analytics-notice/state";

export type PayCardPersistedState = PayCardFeatureTourState &
  PayCardBalanceState &
  PayCardLoginIntroState &
  PayCardOnboardingWidgetPersistedState;

const ACCOUNTS_KEY = "accounts";
const ACCOUNTS_KEY_SORT = "accounts.sort";
const ACCOUNTS_DB_PREFIX = "accounts.active.";
const ASYNC_STORAGE_CLEANUP_KEY = "accounts.asyncStorageCleanup";
const ASYNC_STORAGE_SWEEP_KEY = "accounts.asyncStorageSweep";
const COUNTERVALUES_DB_PREFIX = "countervalues.";
/** Used only at boot for migration from legacy "user" into identities. */
export async function getUser(): Promise<User> {
  const user = (await storage.get("user")) as User;
  return user;
}
export async function deleteUser(): Promise<void> {
  await storage.delete("user");
}
export async function getSettings(): Promise<Partial<SettingsState> | null | undefined> {
  const settings = (await storage.get("settings")) as Partial<SettingsState> | null | undefined;
  return settings;
}
export async function saveSettings(obj: Partial<SettingsState>): Promise<void> {
  await storage.save("settings", obj);
}

export const getCountervalues: typeof unsafeGetCountervalues = atomicQueue(unsafeGetCountervalues);
export const saveCountervalues: typeof unsafeSaveCountervalues =
  atomicQueue(unsafeSaveCountervalues);
export async function unsafeGetCountervalues(): Promise<CounterValuesStateRaw> {
  const keys = await getKeys(COUNTERVALUES_DB_PREFIX);

  if (!keys.length) {
    return {
      status: {},
    };
  }

  // A multi-get drops missing values, so read each key on its own to keep values with their keys
  const entries = await Promise.all(
    keys.map(
      async key =>
        [
          key.slice(COUNTERVALUES_DB_PREFIX.length),
          (await storage.get(key)) as RateMapRaw | CounterValuesStatus | undefined,
        ] as const,
    ),
  );

  return entries.reduce(
    (prev: CounterValuesStateRaw, [pair, val]) =>
      val === undefined || val === null
        ? prev
        : ({
            ...prev,
            [pair]: val,
          } as CounterValuesStateRaw),
    {} as CounterValuesStateRaw,
  );
}

async function getKeys(prefix: string) {
  return (await storage.keys()).filter(k => k.indexOf(prefix) === 0);
}

async function unsafeSaveCountervalues(state: CounterValuesStateRaw): Promise<void> {
  const data = Object.entries(state).map<[string, RateMapRaw | CounterValuesStatus]>(
    ([key, val]) => [`${COUNTERVALUES_DB_PREFIX}${key}`, val],
  );
  const dataKeys = new Set(data.map(([k]) => k));
  const deletedKeys = (await getKeys(COUNTERVALUES_DB_PREFIX)).filter(k => !dataKeys.has(k));
  await storage.save(data);

  if (deletedKeys.length) {
    await storage.delete(deletedKeys);
  }
}

export async function getBle(): Promise<BleState> {
  const ble = (await storage.get("ble")) as BleState;
  return ble;
}
export async function saveBle(obj: BleState): Promise<void> {
  await storage.save("ble", obj);
}

export function getHistory(): Promise<HistoryState | null> {
  return storage.get("history") as Promise<HistoryState | null>;
}
export async function saveHistory(obj: HistoryState): Promise<void> {
  await storage.save("history", obj);
}
export async function getKnownDevices(): Promise<KnownDevicesState | null> {
  const persistedKnownDevices = await storage.get<PersistedKnownDevicesState>("knownDevices");

  if (!persistedKnownDevices || Array.isArray(persistedKnownDevices)) {
    return null;
  }

  return {
    knownDevices: persistedKnownDevices.knownDevices.flatMap(device => {
      const knownDevice = mapPersistedKnownDeviceToKnownDevice(device);
      return knownDevice ? [knownDevice] : [];
    }),
  };
}
export async function saveKnownDevices(obj: PersistedKnownDevicesState): Promise<void> {
  await storage.save("knownDevices", obj);
}

type StoredAccount = { data: AccountRaw; version: number };
/**
 * The record of an account in plain storage. `privateDataInStore` says that the account's private
 * data is in the encrypted store: written with the record in one key, it is what decides whether an
 * entry belongs to the account, so no write cut short can attach an entry the account dropped.
 */
type StoredAccountRecord = StoredAccount & {
  privateDataInStore?: true;
  /** The revision of the entry the record was saved against. */
  privateDataRevision?: string;
  /**
   * Set by a save made while the store could not be opened, when it changed the public state of the
   * account. Together with the entry's revision, it tells that the record is newer than the entry.
   */
  publicStateSaved?: PublicStateMark;
};
type AccountRawWithPrivateInfo = AccountRaw & { privateInfo?: unknown };

/**
 * What the encrypted store keeps for an account with private info: the private info, the
 * operations, pending ones included, since they carry the decrypted shielded history (amounts,
 * memos), and the balances, which include the shielded total and its breakdown by pool. The block
 * height they were computed at is kept with them, and so are the family resources, such as the UTXOs
 * the balance counts. A new revision is given on every write, so a record can tell which version of
 * the entry it was saved against.
 */
type PrivateAccountData = Pick<
  AccountRaw,
  | "operations"
  | "pendingOperations"
  | "operationsCount"
  | "balance"
  | "spendableBalance"
  | "balances"
  | "balanceHistoryCache"
  | "blockHeight"
> & { privateInfo: unknown; revision?: string; resources?: FamilyResources };

/** The `<family>Resources` fields of an account, such as `bitcoinResources`. */
type FamilyResources = Record<string, unknown>;

const familyResourcesOf = (data: AccountRaw): FamilyResources | undefined => {
  const entries = Object.entries(data).filter(([key]) => key.endsWith("Resources"));
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

const hasPrivateInfo = (data: AccountRawWithPrivateInfo) => data.privateInfo != null;

const isPrivateAccountData = (value: unknown): value is PrivateAccountData =>
  typeof value === "object" && value !== null && "privateInfo" in value;

const toPrivateAccountData = (
  data: AccountRawWithPrivateInfo,
  revision: string,
): PrivateAccountData => {
  const resources = familyResourcesOf(data);
  return {
    revision,
    ...(resources && { resources }),
    privateInfo: data.privateInfo,
    operations: data.operations ?? [],
    pendingOperations: data.pendingOperations ?? [],
    ...(data.operationsCount === undefined ? {} : { operationsCount: data.operationsCount }),
    balance: data.balance,
    ...(data.spendableBalance === undefined ? {} : { spendableBalance: data.spendableBalance }),
    ...(data.balances === undefined ? {} : { balances: data.balances }),
    ...(data.balanceHistoryCache === undefined
      ? {}
      : { balanceHistoryCache: data.balanceHistoryCache }),
    blockHeight: data.blockHeight,
  };
};

/**
 * The record kept in plain storage for an account with private info. Without the encrypted entry
 * the account reads as empty until its next sync: the operation count falls back to the operations,
 * the balance rows default to the zero balance and the history cache is rebuilt from operations.
 */
const withoutPrivateAccountData = (data: AccountRawWithPrivateInfo): AccountRaw => {
  const {
    privateInfo: _privateInfo,
    operationsCount: _operationsCount,
    balances: _balances,
    balanceHistoryCache: _balanceHistoryCache,
    ...rest
  } = data;
  return {
    ...rest,
    operations: [],
    pendingOperations: [],
    balance: "0",
    ...(rest.spendableBalance === undefined ? {} : { spendableBalance: "0" }),
  };
};

type OperationRawList = AccountRaw["operations"];

/**
 * Both lists, the record's copy of an operation winning but for the private metadata it lacks,
 * newest first. A sync without the encrypted store recreates an operation from public data only.
 */
const mergeOperations = (
  stored: OperationRawList,
  saved: OperationRawList,
  metadata: PrivateOperationMetadata,
): OperationRawList => {
  const storedById = new Map(stored.map(operation => [operation.id, operation]));
  const savedIds = new Set(saved.map(({ id }) => id));
  const reconciledSaved = saved.map(operation => {
    const storedOperation = storedById.get(operation.id);
    return storedOperation ? metadata.fromStored(operation, storedOperation) : operation;
  });
  return [...reconciledSaved, ...stored.filter(({ id }) => !savedIds.has(id))].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
};

/**
 * The operations, each one that confirms a pending operation taking from it what only the pending
 * operation holds. The transaction hash links them, as the confirmed id embeds a type the optimistic
 * one lacks.
 */
const withPendingMetadata = (
  operations: OperationRawList,
  pendingOperations: OperationRawList,
  metadata: PrivateOperationMetadata,
): OperationRawList => {
  if (pendingOperations.length === 0) {
    return operations;
  }
  const pendingByHash = new Map(pendingOperations.map(operation => [operation.hash, operation]));
  return operations.map(operation => {
    const pending = pendingByHash.get(operation.hash);
    return pending ? metadata.fromPending(operation, pending) : operation;
  });
};

const sumBalances = (values: BigNumber.Value[]): BigNumber =>
  values.reduce<BigNumber>((total, value) => total.plus(value), new BigNumber(0));

/**
 * The balances of a record saved while the store could not be opened: they were computed without
 * the private data, so they count the public part only, and the stored private rows are added back.
 * The history cache goes too, to be rebuilt from the merged operations.
 */
const reconcileBalances = (
  saved: AccountRaw,
  privateData: PrivateAccountData,
): Partial<PrivateAccountData> => {
  const privateRows = (privateData.balances ?? []).filter(row => row.private);
  return {
    balance: sumBalances([saved.balance, ...privateRows.map(row => row.value)]).toFixed(),
    ...(saved.spendableBalance !== undefined && {
      spendableBalance: sumBalances([
        saved.spendableBalance,
        ...privateRows.map(row => new BigNumber(row.value).minus(row.locked ?? 0)),
      ]).toFixed(),
    }),
    balances: [...(saved.balances ?? []).filter(row => !row.private), ...privateRows],
    balanceHistoryCache: undefined,
  };
};

/**
 * The account with its private data. The entry is the snapshot to restore, balances, block height
 * and family resources included, unless the record says it holds newer public state: it was saved while the store
 * could not be opened, such as after a transparent sync or send made meanwhile, and against this
 * very entry. That public state is merged with the stored private data rather than replaced by it.
 * The merged operations get the filtering a sync applies: a transaction a confirmed one replaced
 * and an unconfirmed one that expired are dropped, and the operation count follows.
 * The balances are reconciled only when the save changed them. A record that does not say so, or
 * that names another revision of the entry, is one whose write failed after the entry's. A pending
 * operation the merged operations confirm is dropped, after handing what it holds to the operation
 * that confirms it. One that a confirmed operation replaced, by spending
 * the same inputs under another hash, or that expired is dropped too.
 */
const withPrivateAccountData = (
  data: AccountRaw,
  { revision: _revision, resources, ...privateData }: PrivateAccountData,
  publicState: PublicStateMark | undefined,
): AccountRaw => {
  if (!publicState) {
    return { ...data, ...privateData, ...resources } as AccountRaw;
  }
  const savedOperations = data.operations ?? [];
  const savedPendingOperations = data.pendingOperations ?? [];
  const family = findCryptoCurrencyById(data.currencyId)?.family;
  const metadata = privateOperationMetadata(family);
  const mergedOperations = withoutReplacedOperations(
    family,
    savedOperations.length > 0
      ? reconcileOperations(
          family,
          mergeOperations(privateData.operations, savedOperations, metadata),
        )
      : privateData.operations,
  );
  const addedOperations = mergedOperations.length - privateData.operations.length;
  const mergedPendingOperations = reconcileOperations(
    family,
    mergeOperations(privateData.pendingOperations, savedPendingOperations, metadata),
  );
  const operations = withPendingMetadata(mergedOperations, mergedPendingOperations, metadata);
  const confirmedHashes = new Set(operations.map(({ hash }) => hash));
  const unconfirmedPendingOperations = mergedPendingOperations.filter(
    ({ hash }) => !confirmedHashes.has(hash),
  );
  const retainedPendingOperations = new Set(
    withoutReplacedOperations(family, [...operations, ...unconfirmedPendingOperations]),
  );
  const pendingOperations = unconfirmedPendingOperations.filter(operation =>
    retainedPendingOperations.has(operation),
  );
  return {
    ...data,
    ...privateData,
    operations,
    pendingOperations,
    ...(addedOperations !== 0 && {
      operationsCount: Math.max(
        0,
        (privateData.operationsCount ?? privateData.operations.length) + addedOperations,
      ),
    }),
    ...(publicState.balances && {
      blockHeight: Math.max(data.blockHeight, privateData.blockHeight),
      ...reconcileBalances(data, privateData),
    }),
  } as AccountRaw;
};

/** What a record says about the public state it holds on top of its entry. */
type PublicStateMark = { balances: boolean };

/** What a load knew of an account whose entry it could not read, to tell what a save changes. */
type NotLoadedAccount = {
  revision: string | undefined;
  mark: PublicStateMark | undefined;
  balancesKey: string;
  operationsKey: string;
};

const balancesKey = ({ blockHeight, balance, spendableBalance }: AccountRaw) =>
  JSON.stringify([blockHeight, balance, spendableBalance]);

const operationsKey = ({ operations, pendingOperations }: AccountRaw) =>
  JSON.stringify([
    (operations ?? []).map(({ id }) => id),
    (pendingOperations ?? []).map(({ id }) => id),
  ]);

/** The mark a save while the store cannot be opened gives the record: what it changed, and before it. */
const markPublicState = (
  data: AccountRaw,
  loaded: NotLoadedAccount,
): PublicStateMark | undefined => {
  const balances = loaded.mark?.balances === true || balancesKey(data) !== loaded.balancesKey;
  return balances || loaded.mark || operationsKey(data) !== loaded.operationsKey
    ? { balances }
    : undefined;
};

/** The mark of a record that names the revision of the entry it is read with. */
const publicStateOf = (
  { privateDataRevision, publicStateSaved }: StoredAccountRecord,
  entry: PrivateAccountData,
): PublicStateMark | undefined =>
  privateDataRevision !== undefined && privateDataRevision === entry.revision
    ? publicStateSaved
    : undefined;

/**
 * Accounts whose record says their private data is in the encrypted store while the store cannot be
 * opened. A save keeps that mark on them, so their data comes back once the store opens again.
 */
const privateDataNotLoaded = new Map<string, NotLoadedAccount>();

/**
 * Entries are removed only on MMKV, the backend that holds every account record once the move to it
 * is done. A session on AsyncStorage may read a copy left behind by that move, such as when the
 * storage cannot initialize, which lacks the accounts added since: their entries must stay. The
 * entries left meanwhile go on the first load on MMKV.
 */
const canRemovePrivateInfo = () => storage.getState().storageType === STORAGE_TYPE.MMKV;

/**
 * Gives each account the private data its record says is in the encrypted store. A record that
 * still holds private info is a legacy copy: the store takes it over and the record is rewritten
 * without it. Then the entries that no record claims are removed, such as those of accounts removed
 * or of private data dropped, even when a write was cut short before their removal. A record that
 * exists but could not be read may claim its entry, so that entry stays.
 */
async function attachPrivateInfo(
  records: StoredAccountRecord[],
  accountKeys: string[],
): Promise<StoredAccount[]> {
  const available = await accountPrivateInfoStore.isAvailable();
  privateDataNotLoaded.clear();
  const loaded = await Promise.all(
    records.map(async record => {
      const { privateDataInStore, privateDataRevision, publicStateSaved, ...account } = record;
      const data = account.data as AccountRawWithPrivateInfo;
      const legacy = hasPrivateInfo(data) ? toPrivateAccountData(data, uuid()) : undefined;
      const inStore = privateDataInStore === true && !legacy;
      if (inStore && !available) {
        privateDataNotLoaded.set(data.id, {
          revision: privateDataRevision,
          mark: publicStateSaved,
          balancesKey: balancesKey(account.data),
          operationsKey: operationsKey(account.data),
        });
      }
      const entry =
        (inStore || legacy) && available ? await accountPrivateInfoStore.get(data.id) : undefined;
      const stored = isPrivateAccountData(entry) ? entry : undefined;
      return { account, record, legacy, inStore, stored };
    }),
  );

  // An entry already in the store is never older than a legacy copy: every save writes the entry
  // before the record, and a copy retained in AsyncStorage stops being written once the account is
  // saved on MMKV. The entry wins, and the legacy copy only has its private data scrubbed.
  const toProtect = loaded.filter(({ legacy, stored }) => legacy && !stored);
  const superseded = loaded.filter(({ legacy, stored }) => legacy && stored);
  const legacyCopies = loaded.filter(({ legacy }) => legacy);

  // The store takes every other legacy copy in one write: it fails only when it is unavailable.
  const legacyCopiesProtected =
    toProtect.length === 0 ||
    (await accountPrivateInfoStore
      .set(toProtect.map(({ account, legacy }) => [account.data.id, legacy]))
      .then(
        () => true,
        () => false,
      ));

  const scrubbed: [string, StoredAccountRecord][] = legacyCopiesProtected
    ? legacyCopies.map(({ account, legacy, stored }) => [
        formatAccountDBKey(account.data.id),
        {
          ...account,
          data: withoutPrivateAccountData(account.data),
          privateDataInStore: true,
          privateDataRevision: stored?.revision ?? legacy?.revision,
        },
      ])
    : [];

  // Until the store holds the legacy copies, their AsyncStorage copies are the only other ones, so no
  // cleanup runs: the list keeps every key queued for the next load.
  const legacyKeys = legacyCopies.map(({ account }) => formatAccountDBKey(account.data.id));
  const cleanupKeys = legacyCopiesProtected ? await scrubLegacyRecords(legacyKeys, scrubbed) : [];
  if (cleanupKeys.length > 0) {
    await cleanUpAsyncStorage(cleanupKeys);
  }

  // The bulk read leaves out a record it cannot parse.
  const loadedIds = new Set(loaded.map(({ account }) => account.data.id));
  const unreadIds = accountKeys
    .map(key => key.slice(ACCOUNTS_DB_PREFIX.length))
    .filter(id => !loadedIds.has(id));
  await removeUnclaimedPrivateInfo([
    ...loaded
      .filter(
        ({ legacy, inStore, stored }) => inStore || (legacy && (legacyCopiesProtected || stored)),
      )
      .map(({ account }) => account.data.id),
    ...unreadIds,
  ]);

  // A legacy copy already holds all of its data, unless the entry that wins over it is read.
  const supersededIds = new Set(superseded.map(({ account }) => account.data.id));
  return loaded.map(({ account, record, stored }) => {
    if (!stored) return account;
    const base = supersededIds.has(account.data.id)
      ? { ...account, data: withoutPrivateAccountData(account.data) }
      : account;
    return {
      ...base,
      data: withPrivateAccountData(base.data, stored, publicStateOf(record, stored)),
    };
  });
}

/**
 * Queues the AsyncStorage cleanup, then rewrites the legacy records without their private info, and
 * returns the keys to clean up. A write that fails keeps the legacy records for the next load to
 * take over again, and never stops the accounts from loading.
 */
async function scrubLegacyRecords(
  legacyKeys: string[],
  scrubbed: [string, StoredAccountRecord][],
): Promise<string[]> {
  try {
    const cleanupKeys = await markAsyncStorageCleanup(legacyKeys);
    if (scrubbed.length > 0) {
      await storage.save(scrubbed);
    }
    return cleanupKeys;
  } catch (e) {
    log("db", "could not rewrite the legacy account records without their private info", e);
    return [];
  }
}

/** Removes the entries no record claims. A removal that fails is retried on the next load. */
async function removeUnclaimedPrivateInfo(claimedIds: string[]): Promise<void> {
  try {
    if (!canRemovePrivateInfo() || !(await accountPrivateInfoStore.isAvailable())) return;
    const claimed = new Set(claimedIds);
    const unclaimed = (await accountPrivateInfoStore.keys()).filter(id => !claimed.has(id));
    if (unclaimed.length > 0) {
      await accountPrivateInfoStore.remove(unclaimed);
    }
  } catch (e) {
    log("db", "could not remove the account private info no account claims", e);
  }
}

/**
 * Adds the legacy records to the list of records whose AsyncStorage copy still has to be cleaned
 * up, and returns the whole list. The list is saved before any record is scrubbed, so a cleanup
 * that a crash or an error interrupts runs again on the next load, when the records no longer
 * show a legacy copy.
 */
async function markAsyncStorageCleanup(legacyKeys: string[]): Promise<string[]> {
  const stored = await storage.get<string[]>(ASYNC_STORAGE_CLEANUP_KEY);
  const pending = Array.isArray(stored) ? (stored as string[]) : [];
  const newKeys = legacyKeys.filter(key => !pending.includes(key));
  if (newKeys.length === 0) return pending;

  const keys = [...pending, ...newKeys];
  await storage.save(ASYNC_STORAGE_CLEANUP_KEY, keys);
  return keys;
}

/**
 * AsyncStorage keeps its own copies after the move to MMKV, so those are scrubbed too, and the
 * chunks that the longer legacy records leave behind in AsyncStorage are removed. Once both steps
 * succeed, the list keeps only the copies that could not be read, so one of them holds back no other.
 */
async function cleanUpAsyncStorage(keys: string[]): Promise<void> {
  try {
    const unreadKeys =
      storage.getState().storageType === STORAGE_TYPE.MMKV
        ? await scrubRetainedAsyncStorageRecords(keys)
        : [];
    await asyncStorageWrapper.removeStaleChunks(keys.filter(key => !unreadKeys.includes(key)));
    if (unreadKeys.length > 0) {
      await storage.save(ASYNC_STORAGE_CLEANUP_KEY, unreadKeys);
    } else {
      await storage.delete(ASYNC_STORAGE_CLEANUP_KEY);
    }
  } catch (e) {
    log("db", "could not scrub the account records left in AsyncStorage", e);
  }
}

/** The AsyncStorage copy without the account's private data, claiming its entry in the store. */
const scrubbedCopy = (record: StoredAccountRecord): StoredAccountRecord => ({
  ...record,
  data: withoutPrivateAccountData(record.data),
  privateDataInStore: true,
});

/**
 * Scrubs the AsyncStorage copies, and returns the keys of those it could not, to retry: a copy whose
 * read failed may still hold private info. A copy that cannot be parsed never will be: it is replaced
 * by the scrubbed primary record, or deleted with its chunks once the account is gone.
 */
async function scrubRetainedAsyncStorageRecords(keys: string[]): Promise<string[]> {
  const retainedKeys = new Set(await asyncStorageWrapper.keys());
  const reads = await Promise.all(
    keys
      .filter(key => retainedKeys.has(key))
      .map(async key => {
        const read = await asyncStorageWrapper
          .read<StoredAccountRecord>(key)
          .catch(() => ({ status: "failed" }) as const);
        return [key, read] as const;
      }),
  );
  const unreadKeys = reads.filter(([, read]) => read.status === "failed").map(([key]) => key);

  // Every key here belongs to an account with private data, so whatever the copy still holds of it
  // goes, private info or not: a copy written after the private info moved out keeps the history.
  // The copy also claims the entry, so a session that falls back to AsyncStorage keeps it.
  const scrubbed = reads.flatMap<[string, StoredAccountRecord]>(([key, read]) => {
    if (read.status !== "found" || !read.value?.data) return [];
    const record = read.value;
    const copy = scrubbedCopy(record);
    return record.privateDataInStore === true &&
      JSON.stringify(copy.data) === JSON.stringify(record.data)
      ? []
      : [[key, copy]];
  });

  const malformedKeys = reads.filter(([, read]) => read.status === "malformed").map(([key]) => key);
  const primaryKeys = new Set(malformedKeys.length > 0 ? await storage.keys() : []);
  const removedAccountKeys = malformedKeys.filter(key => !primaryKeys.has(key));
  const replacements = await Promise.all(
    malformedKeys
      .filter(key => primaryKeys.has(key))
      .map(async key => [key, await storage.get<StoredAccountRecord>(key)] as const),
  );
  replacements.forEach(([key, primary]) => {
    if (primary && !Array.isArray(primary) && primary.data) {
      scrubbed.push([key, scrubbedCopy(primary)]);
    } else {
      unreadKeys.push(key);
    }
  });

  if (scrubbed.length > 0) {
    await asyncStorageWrapper.save(scrubbed);
  }
  if (removedAccountKeys.length > 0) {
    await asyncStorageWrapper.deleteExact(removedAccountKeys);
  }
  return unreadKeys;
}

const formatAccountDBKey = (id: string): string => `${ACCOUNTS_DB_PREFIX}${id}`;

/** get Db accounts keys */
function onlyAccountsKeys(keys: string[]): Array<string> {
  return keys.filter(key => key.indexOf(ACCOUNTS_DB_PREFIX) === 0);
}

/**
 * Once, after the move to MMKV: queues for cleanup every account copy AsyncStorage kept that still
 * holds private info, including those of accounts removed since the move, which no load reads.
 * AsyncStorage is never read again once the move is done, so its other copies are left as they are.
 */
async function sweepRetainedAsyncStorageAccounts(): Promise<void> {
  if (storage.getState().storageType !== STORAGE_TYPE.MMKV) return;
  try {
    if (await storage.get(ASYNC_STORAGE_SWEEP_KEY)) return;
    const accountKeys = onlyAccountsKeys(await asyncStorageWrapper.keys());
    const records = await Promise.all(
      accountKeys.map(
        async key => [key, await asyncStorageWrapper.get<StoredAccount>(key)] as const,
      ),
    );
    // A copy that cannot be read may still hold private info: the cleanup retries it.
    const keysToClean = records
      .filter(([, value]) => {
        const record = value as StoredAccount | undefined;
        return record === undefined || (record.data !== undefined && hasPrivateInfo(record.data));
      })
      .map(([key]) => key);
    await markAsyncStorageCleanup(keysToClean);
    await storage.save(ASYNC_STORAGE_SWEEP_KEY, true);
  } catch (e) {
    log("db", "could not list the account copies left in AsyncStorage", e);
  }
}

/** Runs an AsyncStorage cleanup a previous load left unfinished. */
async function resumeAsyncStorageCleanup(): Promise<void> {
  const pending = await markAsyncStorageCleanup([]);
  if (pending.length > 0) {
    await cleanUpAsyncStorage(pending);
  }
}

// get accounts specific method to aggregate all account keys into the correct format
async function unsafeGetAccounts(): Promise<{
  active: StoredAccount[];
}> {
  await migrateAccountsIfNecessary();
  const keys = await storage.keys();
  const accountKeys = onlyAccountsKeys(keys);
  await sweepRetainedAsyncStorageAccounts();

  // if some account keys, we retrieve them and return
  if (accountKeys && accountKeys.length > 0) {
    const stored = await storage.get<StoredAccountRecord>(accountKeys);
    let active = Array.isArray(stored) ? stored : [];

    if (keys.includes(ACCOUNTS_KEY_SORT)) {
      const ids = (await storage.get(ACCOUNTS_KEY_SORT)) as string[];
      active = active
        .map<[StoredAccountRecord, number]>(a => [a, ids.indexOf(a.data.id)])
        .sort((a, b) => a[1] - b[1])
        .map(a => a[0]);
    }

    return {
      active: await attachPrivateInfo(active, accountKeys),
    };
  }

  privateDataNotLoaded.clear();
  await removeUnclaimedPrivateInfo([]);
  await resumeAsyncStorageCleanup();

  // fallback to empty state
  return {
    active: [],
  };
}

/** save accounts method between SQLite db and redux store persist */
async function unsafeSaveAccounts(
  {
    active: newAccounts,
  }: {
    active: StoredAccount[];
  },
  stats?:
    | {
        changed: string[];
      }
    | null
    | undefined,
): Promise<void> {
  log("db", "saving accounts...");
  const keys = await storage.keys();
  const currentAccountKeys = onlyAccountsKeys(keys);

  /** format data for DB persist */
  const dbData: [string, StoredAccount][] = newAccounts.map(({ data, version }) => [
    formatAccountDBKey(data.id),
    { data, version },
  ]);

  /** Find current DB accounts keys diff with app state to remove them */
  const deletedKeys =
    currentAccountKeys && currentAccountKeys.length
      ? currentAccountKeys.filter(key => dbData.every(([accountKey]) => accountKey !== key))
      : [];
  // we only save those who effectively changed
  const dbDataWithOnlyChanges = !stats
    ? dbData
    : dbData.filter(([_key, { data }]) => stats.changed.includes(data.id));

  // The store's availability is decided once for the session: once it opens, nothing is unloaded.
  const storeAvailable = await accountPrivateInfoStore.isAvailable();
  if (storeAvailable) privateDataNotLoaded.clear();

  const privateInfoToSet: [string, PrivateAccountData][] = [];
  const privateInfoToRemove: string[] = [];
  const persistedChanges = dbDataWithOnlyChanges.map<[string, StoredAccountRecord]>(
    ([key, { data, version }]) => {
      if (hasPrivateInfo(data)) {
        const revision = uuid();
        privateInfoToSet.push([data.id, toPrivateAccountData(data, revision)]);
        return [
          key,
          {
            data: withoutPrivateAccountData(data),
            version,
            privateDataInStore: true,
            privateDataRevision: revision,
          },
        ];
      }
      // Loaded without the private data its record claims: the claim stays until the store opens,
      // and the record names the entry it was loaded without, with what the save changed on it.
      const notLoaded = privateDataNotLoaded.get(data.id);
      if (notLoaded) {
        const publicStateSaved = markPublicState(data, notLoaded);
        return [
          key,
          {
            data,
            version,
            privateDataInStore: true,
            ...(notLoaded.revision !== undefined && { privateDataRevision: notLoaded.revision }),
            ...(publicStateSaved && { publicStateSaved }),
          },
        ];
      }
      privateInfoToRemove.push(data.id);
      return [key, { data, version }];
    },
  );

  // Written before the records: on failure, its accounts keep their last record and the others save.
  const privateInfoWrite: { saved: true } | { saved: false; error: unknown } =
    privateInfoToSet.length === 0
      ? { saved: true }
      : await accountPrivateInfoStore.set(privateInfoToSet).then(
          () => ({ saved: true as const }),
          error => {
            log(
              "db",
              "could not save account private info, those accounts keep their last record",
              { error: String(error) },
            );
            return { saved: false as const, error };
          },
        );
  const privateInfoSaved = privateInfoWrite.saved;
  const unsavedKeys = new Set(
    privateInfoSaved ? [] : privateInfoToSet.map(([id]) => formatAccountDBKey(id)),
  );
  const savedChanges = persistedChanges.filter(([key]) => !unsavedKeys.has(key));

  const asyncStorageCleanupKeys =
    privateInfoSaved &&
    storage.getState().storageType === STORAGE_TYPE.ASYNC_STORAGE &&
    privateInfoToSet.length > 0
      ? await markAsyncStorageCleanup(privateInfoToSet.map(([id]) => formatAccountDBKey(id)))
      : [];

  /** persist store data to DB */
  await storage.save<StoredAccountRecord | string[]>([
    ...savedChanges, // also store an index of ids to keep sort in memory
    [ACCOUNTS_KEY_SORT, newAccounts.map(a => a.data.id)],
  ]);

  if (asyncStorageCleanupKeys.length > 0) {
    await cleanUpAsyncStorage(asyncStorageCleanupKeys);
  }

  /** then delete potential removed keys */
  if (deletedKeys.length > 0) {
    await storage.delete(deletedKeys);
  }

  // Once no record claims them, the entries go. A removal that fails or is cut short leaves an
  // entry no record claims, which the next load removes.
  const deletedAccountIds = deletedKeys.map(key => key.slice(ACCOUNTS_DB_PREFIX.length));
  deletedAccountIds.forEach(id => privateDataNotLoaded.delete(id));
  if (storeAvailable && canRemovePrivateInfo()) {
    await removeStoredPrivateInfo([...privateInfoToRemove, ...deletedAccountIds]);
  }

  log(
    "db",
    "saved " +
      dbDataWithOnlyChanges.length +
      " accounts" +
      (deletedKeys.length ? " and deleted " + deletedKeys.length : ""),
  );

  if (!privateInfoWrite.saved) {
    throw privateInfoWrite.error;
  }
}

async function removeStoredPrivateInfo(accountIds: string[]): Promise<void> {
  try {
    const storedIds = new Set(await accountPrivateInfoStore.keys());
    const toRemove = accountIds.filter(id => storedIds.has(id));
    if (toRemove.length > 0) {
      await accountPrivateInfoStore.remove(toRemove);
    }
  } catch (e) {
    log("db", "could not remove account private info, the next load will", e);
  }
}

/**
 * Account reads and saves run one at a time, in order: a read removes the entries no record claims,
 * so it must not see the records of a save still writing its entries.
 */
let accountsQueue: Promise<unknown> = Promise.resolve();
function inAccountsQueue<T>(task: () => Promise<T>): Promise<T> {
  const run = accountsQueue.then(task);
  accountsQueue = run.catch(() => undefined);
  return run;
}

export const getAccounts: typeof unsafeGetAccounts = () => inAccountsQueue(unsafeGetAccounts);
export const saveAccounts: typeof unsafeSaveAccounts = (...args) =>
  inAccountsQueue(() => unsafeSaveAccounts(...args));

async function migrateAccountsIfNecessary(): Promise<void> {
  const keys = await storage.keys();

  /** check if old data is present */
  const hasOldAccounts = keys.includes(ACCOUNTS_KEY);

  if (hasOldAccounts) {
    log("db", "should migrateAccountsIfNecessary");
    let oldAccounts: {
      active: { data: Account }[];
    } | null = null;

    try {
      /** fetch old accounts db data */
      oldAccounts = (await storage.get(ACCOUNTS_KEY)) as {
        active: { data: Account }[];
      };
    } catch (e) {
      /** catch possible "Row too big to fit into CursorWindow" */
      console.error(e);
    }

    /** format old data to be saved on an account based key */
    const accountsData: { data: Account }[] = (oldAccounts && oldAccounts.active) || [];
    const newDBData: [string, { data: Account; version: number }][] = accountsData.map(
      ({ data }) => [
        formatAccountDBKey(data.id),
        {
          data,
          version: 1,
        },
      ],
    );

    /** save new formatted data then remove old data from DB */
    await storage.save(newDBData);
    await storage.delete(ACCOUNTS_KEY);
    log("db", "done migrateAccountsIfNecessary");
  }
}

export function getPostOnboardingState(): Promise<PostOnboardingState> {
  return storage.get("postOnboarding") as Promise<PostOnboardingState>;
}

export async function savePostOnboardingState(obj: PostOnboardingState): Promise<void> {
  await storage.save("postOnboarding", obj);
}

export function getLargeScreenUpsellModalState(): Promise<LargeScreenUpsellModalState | null> {
  return storage.get("largeScreenUpsellModal") as Promise<LargeScreenUpsellModalState | null>;
}

export async function saveLargeScreenUpsellModalState(
  largeScreenUpsellModalState: LargeScreenUpsellModalState,
): Promise<void> {
  await storage.save("largeScreenUpsellModal", largeScreenUpsellModalState);
}

export function getPredictionsState(): Promise<unknown> {
  return storage.get("predictions");
}

export async function savePredictionsState(predictionsState: PredictionsState): Promise<void> {
  await storage.save("predictions", predictionsState);
}

export function getMarketState(): Promise<MarketState> {
  return storage.get("market") as Promise<MarketState>;
}

export async function saveMarketState(obj: MarketState): Promise<void> {
  await storage.save("market", obj);
}

export function getMarketListConfig(): Promise<MarketListConfigState | null> {
  return storage.get("marketListConfig") as Promise<MarketListConfigState | null>;
}

export async function saveMarketListConfig(obj: MarketListConfigState): Promise<void> {
  await storage.save("marketListConfig", obj);
}

export function getMarketBannerState(): Promise<MarketBannerState | null> {
  return storage.get("marketBanner") as Promise<MarketBannerState | null>;
}

export async function saveMarketBannerState(obj: MarketBannerState): Promise<void> {
  await storage.save("marketBanner", obj);
}

export function getPayCardState(): Promise<PayCardPersistedState | null> {
  return storage.get("payCard") as Promise<PayCardPersistedState | null>;
}

export async function savePayCardState(obj: PayCardPersistedState): Promise<void> {
  await storage.save("payCard", obj);
}

export function getReceiveVerifyHintState(): Promise<ReceiveVerifyHintState | null> {
  return storage.get("receiveVerifyHint") as Promise<ReceiveVerifyHintState | null>;
}

export async function saveReceiveVerifyHintState(obj: ReceiveVerifyHintState): Promise<void> {
  await storage.save("receiveVerifyHint", obj);
}

export function getAccountAnalyticsIntroductionState(): Promise<unknown> {
  return storage.get("accountAnalyticsIntroduction");
}

export async function saveAccountAnalyticsIntroductionState(
  obj: AccountAnalyticsIntroductionState,
): Promise<void> {
  await storage.save("accountAnalyticsIntroduction", obj);
}

export function getTrustchainState(): Promise<TrustchainStore> {
  return storage.get("trustchain") as Promise<TrustchainStore>;
}

export async function saveTrustchainState(obj: TrustchainStore): Promise<void> {
  await storage.save("trustchain", obj);
}

export async function getWalletExportState(): Promise<ExportedWalletState> {
  const wallet = (await storage.get("wallet")) as ExportedWalletState;
  return wallet;
}

export async function saveWalletExportState(obj: ExportedWalletState): Promise<void> {
  await storage.save("wallet", obj);
}

export async function getProtect(): Promise<ProtectState> {
  const protect = (await storage.get("protect")) as ProtectState;
  return protect;
}

function identitySelector<V>(state: V): V {
  return state;
}

export function useDB<State, Selected>(
  key: string,
  initialState: State,
  // @ts-expect-error State !== Selected
  selector: (state: State) => Selected = identitySelector,
): StateDB<State, Selected> {
  return useDBRaw<State, Selected>({
    initialState,
    getter: useCallback(() => storage.get(key) as Promise<State>, [key]),
    setter: useCallback((state: State) => storage.save(key, state), [key]),
    selector,
  });
}

export function getLargeMoverState(): Promise<LargeMoverState> {
  return storage.get("largeMover") as Promise<LargeMoverState>;
}
export async function saveLargeMoverState(state: LargeMoverState): Promise<void> {
  await storage.save("largeMover", state);
}

export function getCryptoAssetsCacheState(): Promise<PersistedCAL | null> {
  return storage.get("cryptoAssetsCache") as Promise<PersistedCAL | null>;
}
export async function saveCryptoAssetsCacheState(persistedData: PersistedCAL): Promise<void> {
  // Hashes alone are saved too, so a changed hash that evicts every token also clears them on disk
  if (persistedData.tokens.length > 0 || persistedData.hashes !== undefined) {
    await storage.save("cryptoAssetsCache", persistedData);
  }
}

export function getIdentities(): Promise<PersistedIdentities | null> {
  return storage.get("identities") as Promise<PersistedIdentities | null>;
}
export async function saveIdentities(persistedData: PersistedIdentities): Promise<void> {
  await storage.save("identities", persistedData);
}

export function getFeatureFlagsState(): Promise<Pick<
  FeatureFlagsState,
  "overrides" | "bannerVisible"
> | null> {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return storage.get("featureFlags") as Promise<Pick<
    FeatureFlagsState,
    "overrides" | "bannerVisible"
  > | null>;
}
export async function saveFeatureFlagsState(
  obj: Pick<FeatureFlagsState, "overrides" | "bannerVisible">,
): Promise<void> {
  await storage.save("featureFlags", obj);
}

/** `overrides` is untrusted until `sanitizePersistedOverrides` validates it. */
export function getLiveConfigOverridesState(): Promise<{ overrides?: unknown } | null> {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return storage.get("coinConfigOverrides") as Promise<{ overrides?: unknown } | null>;
}
export async function saveLiveConfigOverridesState(obj: LiveConfigOverridesState): Promise<void> {
  await storage.save("coinConfigOverrides", obj);
}
