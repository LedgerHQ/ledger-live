import { migrateLegacyCryptoCounterValue } from "~/renderer/reducers/settings";

type SavedSettings = Record<string, unknown>;

type SavedSettingsUpgrade = {
  name: string;
  upgrade: (saved: SavedSettings) => SavedSettings;
};

const withoutKey = (saved: SavedSettings, key: string): SavedSettings => {
  const { [key]: _removed, ...rest } = saved;
  return rest;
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
    name: "supportedCounterValues is derived at runtime",
    upgrade: saved => withoutKey(saved, "supportedCounterValues"),
  },
  {
    name: "sentryLogs becomes crashReporting (LIVE-34932)",
    upgrade: saved =>
      saved.sentryLogs !== undefined && saved.crashReporting === undefined
        ? { ...withoutKey(saved, "sentryLogs"), crashReporting: Boolean(saved.sentryLogs) }
        : saved,
  },
  {
    name: "sidebarCollapsed is session-only",
    upgrade: saved => withoutKey(saved, "sidebarCollapsed"),
  },
];

export const upgradeSavedSettings = <T extends SavedSettings>(saved: T): T =>
  // The steps only migrate or drop legacy keys, so the result keeps the caller's shape.
  SAVED_SETTINGS_UPGRADES.reduce<SavedSettings>(
    (settings, { upgrade }) => upgrade(settings),
    saved,
  ) as T;
