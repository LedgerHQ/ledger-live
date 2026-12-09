import storage from "LLM/storage";
import isEmpty from "lodash/isEmpty";
import { liveAppStorageKey } from "@ledgerhq/live-common/wallet-api/storageKey";
import {
  LEGACY_LIVE_APP_VALUES,
  type LegacyLiveAppValue,
  legacyKeyOf,
  pickLegacyValuesToMigrate,
} from "@ledgerhq/live-common/wallet-api/legacyStorageMigration";

export async function getStoreValue<T>(key: string, storeId: string): Promise<T | undefined> {
  const value = await storage.get(liveAppStorageKey(storeId, key));
  return isEmpty(value) ? undefined : (value as T);
}

export function setStoreValue(key: string, value: string, storeId: string) {
  return storage.save(liveAppStorageKey(storeId, key), value);
}

// No Live App can write it: their keys start with `liveapp:`, and every legacy key has a dash.
export const LEGACY_VALUES_MIGRATED_KEY = "legacyLiveAppValuesMigrated";

async function pickValueToMigrate(value: LegacyLiveAppValue): Promise<[string, string][]> {
  const legacyKey = legacyKeyOf(value);
  const currentKey = liveAppStorageKey(value.storeId, value.key);
  try {
    const [legacyValue, currentValue] = await Promise.all([
      storage.get(legacyKey),
      storage.get(currentKey),
    ]);
    return Object.entries(
      pickLegacyValuesToMigrate({ [legacyKey]: legacyValue }, { [currentKey]: currentValue }, [
        value,
      ]),
    );
  } catch (error) {
    // Malformed JSON stays malformed, so skip only this value. Any other failure may pass:
    // rethrow it, so the marker is not saved and the next launch retries.
    if (error instanceof Error && error.name === "SyntaxError") return [];
    throw error;
  }
}

export async function migrateLegacyLiveAppValues(): Promise<void> {
  if ((await storage.get(LEGACY_VALUES_MIGRATED_KEY)) === true) return;
  const values = await Promise.all(LEGACY_LIVE_APP_VALUES.map(pickValueToMigrate));
  await Promise.all(values.flat().map(([key, value]) => storage.save(key, value)));
  await storage.save(LEGACY_VALUES_MIGRATED_KEY, true);
}
