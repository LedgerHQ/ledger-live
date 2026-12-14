import {
  migrateLegacyCryptoCounterValue,
  migrateLegacyStarredMarketCoins,
} from "~/reducers/settings";

type SavedSettings = Record<string, unknown>;

type SavedSettingsUpgrade = Readonly<{
  name: string;
  upgrade: (saved: SavedSettings) => SavedSettings;
}>;

const counterValueTickerToLedgerId: SavedSettingsUpgrade = {
  name: "counterValueTickerToLedgerId",
  upgrade: saved =>
    typeof saved.counterValue === "string"
      ? { ...saved, counterValue: migrateLegacyCryptoCounterValue(saved.counterValue) }
      : saved,
};

const starredDaiV2ToDaiMarketCoin: SavedSettingsUpgrade = {
  name: "starredDaiV2ToDaiMarketCoin",
  upgrade: saved =>
    Array.isArray(saved.starredMarketCoins)
      ? { ...saved, starredMarketCoins: migrateLegacyStarredMarketCoins(saved.starredMarketCoins) }
      : saved,
};

/** Each move of a setting out of the app adds its own step here, after the existing ones. */
export const SAVED_SETTINGS_UPGRADES: readonly SavedSettingsUpgrade[] = [
  counterValueTickerToLedgerId,
  starredDaiV2ToDaiMarketCoin,
];

export function upgradeSavedSettings<Saved extends SavedSettings | null | undefined>(
  saved: Saved,
): Saved {
  if (!saved) return saved;
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return SAVED_SETTINGS_UPGRADES.reduce<SavedSettings>(
    (current, step) => step.upgrade(current),
    saved,
  ) as Saved;
}
