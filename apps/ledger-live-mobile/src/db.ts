import { log } from "@ledgerhq/logs";
import { atomicQueue } from "@ledgerhq/live-common/promise";
import type { Account, AccountRaw, PostOnboardingState } from "@ledgerhq/types-live";
import type {
  CounterValuesStateRaw,
  RateMapRaw,
  CounterValuesStatus,
} from "@domain/entity-market-countervalues";
import type { RentStorage } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { StateDB, useDBRaw } from "@ledgerhq/live-common/hooks/useDBRaw";
import { useCallback } from "react";
import storage from "LLM/storage";
import { PENDING_ENERGY_RENTS_KEY } from "LLM/storage/constants";
import mmkvStorageWrapper from "LLM/storage/mmkvStorageWrapper";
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
import {
  AGENT_INTENT_IDENTITY_KEY,
  readStoredAgentIntentIdentity,
  type PersistedAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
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
      active,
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

  /** persist store data to DB */
  await storage.save<StoredAccount | string[]>([
    ...dbDataWithOnlyChanges, // also store an index of ids to keep sort in memory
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

// Always in MMKV, whichever backend the storage migration selects: switching, resetting or purging
// that backend must never lose the key a trustchain member was added with.
const agentIntentIdentityStorage = {
  get: (key: string) =>
    Promise.resolve().then(() => {
      const value = mmkvStorageWrapper.getStrict(key);
      // MMKV holds plain JSON: anything but an object is a value this version cannot read.
      if (
        value !== undefined &&
        (typeof value !== "object" || value === null || Array.isArray(value))
      ) {
        throw new TypeError("The stored Agent Intent identity is not an object");
      }
      return value;
    }),
  set: (key: string, value: unknown) =>
    Promise.resolve().then(() => mmkvStorageWrapper.save(key, value)),
};

export function getAgentIntentIdentity(): Promise<unknown> {
  return readStoredAgentIntentIdentity(agentIntentIdentityStorage);
}

/** Synchronous, and throws when MMKV refuses the write, so the caller can refuse the change. */
export function saveAgentIntentIdentity(persisted: PersistedAgentIntentIdentity | undefined): void {
  if (persisted !== undefined) mmkvStorageWrapper.save(AGENT_INTENT_IDENTITY_KEY, persisted);
}

/** MMKV writes are synchronous, and throw when refused: a rent that isn't saved isn't paid. */
export const pendingEnergyRentStorage: RentStorage = {
  load: () => Promise.resolve().then(() => mmkvStorageWrapper.getStrict(PENDING_ENERGY_RENTS_KEY)),
  save: rents =>
    Promise.resolve().then(() => mmkvStorageWrapper.save(PENDING_ENERGY_RENTS_KEY, rents)),
};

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
