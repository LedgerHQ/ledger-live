import {
  migrateLegacyCryptoCounterValue,
  migrateLegacyStarredMarketCoins,
} from "~/reducers/settings";

type SavedSettings = Record<string, unknown>;

type SavedSettingsUpgrade = {
  name: string;
  upgrade: (saved: SavedSettings) => SavedSettings;
};

export const SAVED_SETTINGS_UPGRADES: readonly SavedSettingsUpgrade[] = [
  {
    name: "counterValue ticker becomes a Ledger currency id",
    upgrade: saved =>
      typeof saved.counterValue === "string"
        ? { ...saved, counterValue: migrateLegacyCryptoCounterValue(saved.counterValue) }
        : saved,
  },
  {
    name: "starred DAI v2 token becomes the dai market coin",
    upgrade: saved =>
      Array.isArray(saved.starredMarketCoins)
        ? {
            ...saved,
            starredMarketCoins: migrateLegacyStarredMarketCoins(saved.starredMarketCoins),
          }
        : saved,
  },
];

export const upgradeSavedSettings = <T extends SavedSettings | null | undefined>(saved: T): T => {
  if (!saved) return saved;
  // The steps only migrate legacy values, so the result keeps the caller's shape.
  return SAVED_SETTINGS_UPGRADES.reduce<SavedSettings>(
    (settings, { upgrade }) => upgrade(settings),
    saved,
  ) as T;
};
