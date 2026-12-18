import { useCallback } from "react";
import { db } from "~/renderer/bridge";
import type { Serializable } from "~/bridge/contract";
import { getEnv } from "@shared/env";
import type { ConfigSelectionId } from "@shared/app-config";
import type { RentStorage } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { useDBRaw } from "@ledgerhq/live-common/hooks/useDBRaw";
import { DiscoverDB } from "@ledgerhq/live-common/wallet-api/types";
import accountModel from "~/helpers/accountModel";
import { flushInRounds } from "~/helpers/flushInRounds";
import debounce from "lodash/debounce";

import { Account, AccountRaw, AccountUserData } from "@ledgerhq/types-live";
import { DataModel } from "@ledgerhq/live-common/DataModel";
import { CounterValuesStatus, RateMapRaw } from "@domain/entity-market-countervalues";
import { hubStateSelector } from "@ledgerhq/live-common/postOnboarding/reducer";
import { settingsStoreSelector } from "./reducers/settings";
import logger from "./logger";
import type { KeyRingPersistedState } from "@features/platform-key-ring/persistence";
import { marketStoreSelector } from "./reducers/market";
import { marketBannerStoreSelector } from "./reducers/marketBanner";
import { knownDevicesStoreSelector } from "./reducers/knownDevices";
import { ExportedWalletState } from "~/renderer/reducers/wallet";
import type { PersistedCAL } from "@domain/api-currency-token";
import type { PersistedIdentities } from "@domain/entity-client-identity";
import type { PendingEnergyRent } from "@domain/entity-pending-energy-rent";
import type { PredictionsState } from "@domain/entity-predictions";
import type { FeatureFlagsState } from "@shared/feature-flags";
import type { selectPersistedAgentIntentIdentity } from "@domain/entity-agent-intent-identity";
import type { RestorableLargeScreenUpsellModalState } from "@features/flow-large-screen-upsell";
import type { PayCardBalanceState } from "@features/flow-pay-balance/state";
import type { AccountAnalyticsIntroductionState } from "@features/flow-account-detail-analytics-notice/state";
import type { PayCardFeatureTourState } from "@features/flow-pay-feature-tour/state";
import type { ReceiveVerifyHintState } from "@features/flow-receive/state";
import type { PayCardLoginIntroState } from "@features/flow-pay-card-auth/state";
import type { PayCardOnboardingWidgetPersistedState } from "@features/flow-pay-card-widget/state";

/*
  This file serve as an interface for the RPC binding to the main thread that now manage the config file.
  Because only serialized json can be sent between processes, the transform system now live here.
 */

export type User = {
  id: string;
};

export type Countervalues = Record<string, CounterValuesStatus | RateMapRaw> & {
  status: CounterValuesStatus;
};

export type PostOnboarding = ReturnType<typeof hubStateSelector>;

export type Settings = ReturnType<typeof settingsStoreSelector>;
export type Market = ReturnType<typeof marketStoreSelector>;
export type MarketBanner = ReturnType<typeof marketBannerStoreSelector>;
export type KnownDevices = ReturnType<typeof knownDevicesStoreSelector>;
export type PayCard = PayCardFeatureTourState &
  PayCardBalanceState &
  PayCardLoginIntroState &
  PayCardOnboardingWidgetPersistedState;

type EncryptedUntilUnlocked = string;

// The types seen from the user side.
type DatabaseValues = {
  accounts: Account[];
  user: User;
  countervalues: Countervalues;
  postOnboarding: PostOnboarding;
  settings: Settings;
  trustchain: KeyRingPersistedState;
  agentIntentIdentity:
    | NonNullable<ReturnType<typeof selectPersistedAgentIntentIdentity>>
    | EncryptedUntilUnlocked;
  pendingEnergyRents: PendingEnergyRent[] | EncryptedUntilUnlocked;
  wallet: ExportedWalletState;
  market: Market;
  marketBanner: MarketBanner;
  predictions: PredictionsState;
  knownDevices: KnownDevices;
  cryptoAssets: PersistedCAL;
  featureFlags: Pick<FeatureFlagsState, "overrides" | "bannerVisible">;
  coinConfigOverrides: { overrides: Record<string, unknown> };
  identities: PersistedIdentities;
  lldDatadog: { enabled: boolean; sessionSampleRate: number };
  history: { lastSeenOperationDate: string | null };
  PLAYWRIGHT_RUN: {
    localStorage?: Record<string, string>;
    appConfig?: Record<string, ConfigSelectionId>;
    appConfigDevValues?: Record<string, string>;
  };
  discover: DiscoverDB;
  ptx: {
    lastScreen: string;
  };
  largeScreenUpsellModal: RestorableLargeScreenUpsellModalState;
  payCard: PayCard;
  receiveVerifyHint: ReceiveVerifyHintState;
  accountAnalyticsIntroduction: AccountAnalyticsIntroductionState;
};

// Infers the type seen from the user side (non-raw).
type DatabaseValue<
  K extends keyof DatabaseValues,
  T = K extends keyof Transforms ? Transforms[K] : unknown,
  // This is needed to make the type inference work here.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  V = T extends Transform<any, any> ? Awaited<ReturnType<T["get"]>> : DatabaseValues[K],
> = V;

// A Transformer is a pair of functions to encode/decode the raw data.
type Transform<R, M> = {
  get: (
    raws: Parameters<DataModel<R, M>["decode"]>[0][],
  ) => Promise<Awaited<ReturnType<DataModel<R, M>["decode"]>>[] | null>;
  set: (
    raws: Parameters<DataModel<R, M>["encode"]>[0][],
  ) => Promise<Awaited<ReturnType<DataModel<R, M>["encode"]>>[]>;
};

// A map of transformers.
type Transforms = {
  accounts: Transform<AccountRaw, [Account, AccountUserData]>;
};

const transforms: Transforms = {
  accounts: {
    get: async raws => {
      // NB to prevent parsing encrypted string as JSON
      if (typeof raws === "string") return null;
      const accounts: Array<[Account, AccountUserData]> = [];
      if (raws) {
        for (const raw of raws) {
          try {
            accounts.push(await accountModel.decode(raw));
          } catch (e) {
            logger.critical(e);
          }
        }
      }
      return accounts;
    },
    set: async accounts =>
      Promise.all((accounts || []).map(account => accountModel.encode(account))),
  },
};

export const getKey = async <
  K extends keyof DatabaseValues,
  V = DatabaseValue<K>,
  DV extends V = V,
>(
  ns: string,
  keyPath: K,
  defaultValue?: DV,
): Promise<V> => {
  let data: unknown = await db.getKey(ns, keyPath, defaultValue);
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const transform = transforms[keyPath as keyof Transforms];
  if (transform) {
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    data = await transform.get(data as Parameters<typeof transform.get>[0]);
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return data as V;
};

const SET_KEY_DEBOUNCE_MS = getEnv("PLAYWRIGHT_RUN") ? 0 : 1000;

type DebouncedSetKey = ReturnType<typeof debounce<(value: unknown) => Promise<void>>>;

const debouncedSetKeys = new Map<string, DebouncedSetKey>();

/** A reset increments it: the writes queued before the reset do not reach main. */
let writeGeneration = 0;

const debouncedSinceLastFlush = new Set<DebouncedSetKey>();

function getDebouncedSetKey(ns: string, keyPath: keyof DatabaseValues): DebouncedSetKey {
  const id = `${ns}:${keyPath}`;
  const existing = debouncedSetKeys.get(id);
  if (existing) return existing;

  const write = async (value: unknown, generation: number) => {
    try {
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      const transform = transforms[keyPath as keyof Transforms];
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      const transformedValue = transform
        ? await transform.set(value as Parameters<typeof transform.set>[0])
        : value;
      const resetSinceQueued = generation !== writeGeneration;
      if (resetSinceQueued) return;
      await db.setKey(ns, keyPath, transformedValue as Serializable);
    } catch (e) {
      logger.error("debouncedSetKey failed", { ns, keyPath }, e);
    }
  };
  // An older value that still encodes must not reach main after a newer one.
  let lastWrite: Promise<void> = Promise.resolve();
  const debouncedSetKey = debounce((value: unknown) => {
    const generation = writeGeneration;
    lastWrite = lastWrite.then(() => write(value, generation));
    return lastWrite;
  }, SET_KEY_DEBOUNCE_MS);
  debouncedSetKeys.set(id, debouncedSetKey);
  return debouncedSetKey;
}

export const setKey = <K extends keyof DatabaseValues, V = DatabaseValue<K>, Val extends V = V>(
  ns: string,
  keyPath: K,
  value: Val,
) => {
  const debouncedSetKey = getDebouncedSetKey(ns, keyPath);
  debouncedSinceLastFlush.add(debouncedSetKey);
  debouncedSetKey(value);
};

let lastFlush: Promise<void> = Promise.resolve();

/**
 * Send the debounced `setKey` calls to main now, and wait until main has them.
 * A flush starts when the previous one ends, so it also waits for the writes of that flush.
 */
export const flushPendingWrites = (): Promise<void> => {
  const flush = lastFlush.then(() => flushInRounds(flushDebouncedSetKeys));
  lastFlush = flush.catch(() => undefined);
  return flush;
};

async function flushDebouncedSetKeys(): Promise<boolean> {
  const toFlush = Array.from(debouncedSinceLastFlush);
  debouncedSinceLastFlush.clear();
  await Promise.all(toFlush.map(debouncedSetKey => debouncedSetKey.flush()));
  return debouncedSinceLastFlush.size > 0;
}

export const setEncryptionKey = (encryptionKey: string, currentEncryptionKey?: string) =>
  db.setEncryptionKey(encryptionKey, currentEncryptionKey);

export const removeEncryptionKey = (currentEncryptionKey?: string) =>
  db.removeEncryptionKey(currentEncryptionKey);

export const isEncryptionKeyCorrect = (encryptionKey: string) =>
  db.isEncryptionKeyCorrect(encryptionKey);

export const hasBeenDecrypted = () => db.hasBeenDecrypted();

/** The answer throws once the database was reset after this call. */
function watchReset(label: string): () => void {
  const generation = writeGeneration;
  return () => {
    if (generation !== writeGeneration) {
      throw new Error(`The database was reset before ${label} was written`);
    }
  };
}

/**
 * Writes one key of `app.json` to disk. Reads its value after the debounced writes reached main, so
 * an older value cannot land after it. A reset meanwhile leaves `app.json` without it, so the write
 * rejects.
 */
async function persistNow<K extends "agentIntentIdentity" | "pendingEnergyRents">(
  keyPath: K,
  read: () => DatabaseValues[K] | undefined,
  assertNotReset: () => void,
): Promise<void> {
  await flushPendingWrites();
  const value = read();
  if (value === undefined) return;
  assertNotReset();
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  await db.setKey("app", keyPath, value as Serializable);
  await db.saveNow("app");
  assertNotReset();
}

export const persistAgentIntentIdentity = (
  read: () => DatabaseValues["agentIntentIdentity"] | undefined,
): Promise<void> =>
  persistNow("agentIntentIdentity", read, watchReset("the Agent Intent identity"));

/** For the database as it is now: once reset, its saves reject, those still queued included. */
export function openPendingEnergyRents(): RentStorage {
  const assertNotReset = watchReset("the list of pending energy rents");
  return {
    load: async () => {
      const rents = await getKey("app", "pendingEnergyRents");
      assertNotReset();
      return rents;
    },
    save: rents => persistNow("pendingEnergyRents", () => rents, assertNotReset),
  };
}

export const resetAll = () => {
  writeGeneration++;
  debouncedSetKeys.forEach(debouncedSetKey => debouncedSetKey.cancel());
  debouncedSinceLastFlush.clear();
  return db.resetAll();
};

export const reload = () => db.reload();

export const cleanCache = () => db.cleanCache();

function identitySelector<V>(state: V): V {
  return state;
}

export function useDB<
  Selected,
  K extends keyof DatabaseValues,
  V = DatabaseValue<K>,
  DV extends V = V,
>(
  ns: string,
  keyPath: K,
  initialState: DV,
  // @ts-expect-error State !== Selected
  selector: (state: V) => Selected = identitySelector,
) {
  return useDBRaw<V, Selected>({
    initialState,
    getter: useCallback(() => getKey(ns, keyPath, initialState), [ns, keyPath, initialState]),
    // @ts-expect-error Todo: state doesn't fit
    setter: useCallback(state => setKey(ns, keyPath, state), [ns, keyPath]),
    selector,
  });
}
