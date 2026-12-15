import { liveAppStorageKey } from "./storageKey";

export type LegacyLiveAppValue = {
  storeId: string;
  key: string;
  accepts: (value: unknown) => value is string;
};

const RECOVER_SUBSCRIPTION_STATES: ReadonlySet<unknown> = new Set([
  "BACKUP_DEVICE_CONNECTION",
  "BACKUP_DONE",
  "BACKUP_VERIFY_IDENTITY",
  "NO_SUBSCRIPTION",
  "STARGATE_SUBSCRIBE",
]);

const isRecoverSubscriptionState = (value: unknown): value is string =>
  RECOVER_SUBSCRIPTION_STATES.has(value);

const isDismissedBanner = (value: unknown): value is string => value === "false";

/**
 * Recover store ids whose legacy `SUBSCRIPTION_STATE` and `DISPLAY_BANNER` keys no other Live App
 * store id can produce. `protect-local-dev` and `protect-staging-v2` are left out: the legacy keys
 * of `protect-local` and `protect-staging` can equal theirs.
 */
export const RECOVER_STORE_IDS_TO_MIGRATE = [
  "protect-prod",
  "protect-preprod",
  "protect-staging",
  "protect-local",
  "protect-lumen-staging",
  "protect-lumen-preprod",
] as const;

export const LEGACY_LIVE_APP_VALUES: readonly LegacyLiveAppValue[] =
  RECOVER_STORE_IDS_TO_MIGRATE.flatMap(storeId => [
    { storeId, key: "SUBSCRIPTION_STATE", accepts: isRecoverSubscriptionState },
    { storeId, key: "DISPLAY_BANNER", accepts: isDismissedBanner },
  ]);

export const legacyKeyOf = ({ storeId, key }: Pick<LegacyLiveAppValue, "storeId" | "key">) =>
  `${storeId}-${key}`;

/** Whether no store id but `storeId` can have written the legacy key of `key`. */
export const isLegacyKeyUnambiguous = (
  storeId: string,
  key: string,
  writableStoreIds: Iterable<string>,
): boolean => {
  const legacyKey = legacyKeyOf({ storeId, key });
  for (const other of writableStoreIds) {
    if (other !== storeId && legacyKey.startsWith(`${other}-`)) return false;
  }
  return true;
};

type StoredValues = Readonly<Record<string, unknown>>;

/**
 * The values to write under their current key: each accepted legacy value whose current key holds
 * nothing yet, so a value written since the upgrade is never replaced.
 */
export function pickLegacyValuesToMigrate(
  legacyValues: StoredValues,
  currentValues: StoredValues,
  values: readonly LegacyLiveAppValue[] = LEGACY_LIVE_APP_VALUES,
): Record<string, string> {
  const migrated: Record<string, string> = {};
  for (const value of values) {
    const legacyKey = legacyKeyOf(value);
    const currentKey = liveAppStorageKey(value.storeId, value.key);
    const currentValue = Object.hasOwn(currentValues, currentKey)
      ? currentValues[currentKey]
      : undefined;
    if (currentValue !== undefined && currentValue !== null) continue;
    const legacyValue = Object.hasOwn(legacyValues, legacyKey)
      ? legacyValues[legacyKey]
      : undefined;
    if (value.accepts(legacyValue)) migrated[currentKey] = legacyValue;
  }
  return migrated;
}
