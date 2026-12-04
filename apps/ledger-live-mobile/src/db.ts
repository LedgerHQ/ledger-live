import { log } from "@ledgerhq/logs";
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
type AccountRawWithPrivateInfo = AccountRaw & { privateInfo?: unknown };

const hasPrivateInfo = (data: AccountRawWithPrivateInfo) => data.privateInfo != null;

/**
 * Moves each account's private info to the encrypted store, so the record in plain storage never
 * holds one. A record that still holds one is a legacy copy: the private store takes it over and
 * the record is rewritten without it. An account with no private info is loaded without one.
 */
async function attachPrivateInfo(active: StoredAccount[]): Promise<StoredAccount[]> {
  const loaded = await Promise.all(
    active.map(async account => {
      const { privateInfo: legacyPrivateInfo, ...rest } = account.data as AccountRawWithPrivateInfo;
      const storedPrivateInfo = await accountPrivateInfoStore.get(account.data.id);
      return { account, rest, legacyPrivateInfo, storedPrivateInfo };
    }),
  );

  // The store takes every legacy copy in one write: it fails only when it is unavailable.
  const toProtect = loaded.filter(
    ({ legacyPrivateInfo, storedPrivateInfo }) =>
      legacyPrivateInfo != null && storedPrivateInfo === undefined,
  );
  const legacyCopiesProtected =
    toProtect.length === 0 ||
    (await accountPrivateInfoStore
      .set(toProtect.map(({ account, legacyPrivateInfo }) => [account.data.id, legacyPrivateInfo]))
      .then(
        () => true,
        () => false,
      ));

  const scrubbed: [string, StoredAccount][] = loaded
    .filter(
      ({ legacyPrivateInfo, storedPrivateInfo }) =>
        legacyPrivateInfo != null && (storedPrivateInfo !== undefined || legacyCopiesProtected),
    )
    .map(({ account, rest }) => [formatAccountDBKey(account.data.id), { ...account, data: rest }]);

  const legacyKeys = loaded
    .filter(({ legacyPrivateInfo }) => legacyPrivateInfo != null)
    .map(({ account }) => formatAccountDBKey(account.data.id));
  const cleanupKeys = await markAsyncStorageCleanup(legacyKeys);

  if (scrubbed.length > 0) {
    await storage.save(scrubbed);
  }
  if (cleanupKeys.length > 0) {
    await cleanUpAsyncStorage(cleanupKeys);
  }

  return loaded.map(({ account, rest, legacyPrivateInfo, storedPrivateInfo }) => {
    const privateInfo = storedPrivateInfo ?? legacyPrivateInfo ?? undefined;
    return privateInfo === undefined
      ? { ...account, data: rest }
      : { ...account, data: { ...rest, privateInfo } as AccountRaw };
  });
}

const withoutPrivateInfo = (data: AccountRawWithPrivateInfo): AccountRaw => {
  const { privateInfo: _privateInfo, ...rest } = data;
  return rest;
};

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
 * chunks that the longer legacy records leave behind in AsyncStorage are removed. The list is
 * cleared only once both steps succeed.
 */
async function cleanUpAsyncStorage(keys: string[]): Promise<void> {
  try {
    if (storage.getState().storageType === STORAGE_TYPE.MMKV) {
      await scrubRetainedAsyncStorageRecords(keys);
    }
    await asyncStorageWrapper.removeStaleChunks(keys);
    await storage.delete(ASYNC_STORAGE_CLEANUP_KEY);
  } catch (e) {
    log("db", "could not scrub the account records left in AsyncStorage", e);
  }
}

async function scrubRetainedAsyncStorageRecords(keys: string[]): Promise<void> {
  const retainedKeys = new Set(await asyncStorageWrapper.keys());
  const records = await Promise.all(
    keys
      .filter(key => retainedKeys.has(key))
      .map(async key => {
        const record = await asyncStorageWrapper.get<StoredAccount>(key);
        return [key, record as StoredAccount | undefined] as const;
      }),
  );
  const scrubbed = records.flatMap<[string, StoredAccount]>(([key, record]) =>
    record?.data && hasPrivateInfo(record.data)
      ? [[key, { ...record, data: withoutPrivateInfo(record.data) }]]
      : [],
  );

  if (scrubbed.length > 0) {
    await asyncStorageWrapper.save(scrubbed);
  }
}

const formatAccountDBKey = (id: string): string => `${ACCOUNTS_DB_PREFIX}${id}`;

/** get Db accounts keys */
function onlyAccountsKeys(keys: string[]): Array<string> {
  return keys.filter(key => key.indexOf(ACCOUNTS_DB_PREFIX) === 0);
}

// get accounts specific method to aggregate all account keys into the correct format
async function unsafeGetAccounts(): Promise<{
  active: StoredAccount[];
}> {
  await migrateAccountsIfNecessary();
  const keys = await storage.keys();
  const accountKeys = onlyAccountsKeys(keys);

  // if some account keys, we retrieve them and return
  if (accountKeys && accountKeys.length > 0) {
    const stored = await storage.get<StoredAccount>(accountKeys);
    let active = Array.isArray(stored) ? stored : [];

    if (keys.includes(ACCOUNTS_KEY_SORT)) {
      const ids = (await storage.get(ACCOUNTS_KEY_SORT)) as string[];
      active = active
        .map<[StoredAccount, number]>(a => [a, ids.indexOf(a.data.id)])
        .sort((a, b) => a[1] - b[1])
        .map(a => a[0]);
    }

    return {
      active: await attachPrivateInfo(active),
    };
  }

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

  const privateInfoToSet: [string, unknown][] = [];
  const privateInfoToRemove: string[] = [];
  const persistedChanges = dbDataWithOnlyChanges.map<[string, StoredAccount]>(
    ([key, { data, version }]) => {
      const { privateInfo, ...rest } = data as AccountRawWithPrivateInfo;
      if (hasPrivateInfo(data)) privateInfoToSet.push([data.id, privateInfo]);
      else privateInfoToRemove.push(data.id);
      return [key, { data: rest, version }];
    },
  );

  // The private store is written first: a failed write throws here, before any record is saved.
  if (privateInfoToSet.length > 0) {
    await accountPrivateInfoStore.set(privateInfoToSet);
  }
  const deletedAccountIds = deletedKeys.map(key => key.slice(ACCOUNTS_DB_PREFIX.length));
  const privateInfoIdsToRemove = [...privateInfoToRemove, ...deletedAccountIds];
  if (privateInfoIdsToRemove.length > 0) {
    await accountPrivateInfoStore.remove(privateInfoIdsToRemove);
  }

  /** persist store data to DB */
  await storage.save<StoredAccount | string[]>([
    ...persistedChanges, // also store an index of ids to keep sort in memory
    [ACCOUNTS_KEY_SORT, newAccounts.map(a => a.data.id)],
  ]);

  /** then delete potential removed keys */
  if (deletedKeys.length > 0) {
    await storage.delete(deletedKeys);
  }

  log(
    "db",
    "saved " +
      dbDataWithOnlyChanges.length +
      " accounts" +
      (deletedKeys.length ? " and deleted " + deletedKeys.length : ""),
  );
}

export const getAccounts: typeof unsafeGetAccounts = atomicQueue(unsafeGetAccounts);
export const saveAccounts: typeof unsafeSaveAccounts = atomicQueue(unsafeSaveAccounts);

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
