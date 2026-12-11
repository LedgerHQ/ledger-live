import { migrateLegacyCryptoCounterValue } from "~/renderer/reducers/settings";

type SavedSettings = Record<string, unknown>;

type SavedSettingsUpgrade = Readonly<{
  name: string;
  upgrade: (saved: SavedSettings) => SavedSettings;
}>;

function withoutKey(saved: SavedSettings, key: string): SavedSettings {
  const { [key]: _removed, ...rest } = saved;
  return rest;
}

const counterValueTickerToLedgerId: SavedSettingsUpgrade = {
  name: "counterValueTickerToLedgerId",
  upgrade: saved =>
    typeof saved.counterValue === "string"
      ? { ...saved, counterValue: migrateLegacyCryptoCounterValue(saved.counterValue) }
      : saved,
};

const dropSupportedCounterValues: SavedSettingsUpgrade = {
  name: "dropSupportedCounterValues",
  upgrade: saved => withoutKey(saved, "supportedCounterValues"),
};

const sentryLogsToCrashReporting: SavedSettingsUpgrade = {
  name: "sentryLogsToCrashReporting",
  upgrade: saved => {
    if (saved.sentryLogs === undefined || saved.crashReporting !== undefined) return saved;
    return { ...withoutKey(saved, "sentryLogs"), crashReporting: Boolean(saved.sentryLogs) };
  },
};

const dropSidebarCollapsed: SavedSettingsUpgrade = {
  name: "dropSidebarCollapsed",
  upgrade: saved => withoutKey(saved, "sidebarCollapsed"),
};

/** Each move of a setting out of the app adds its own step here, after the existing ones. */
export const SAVED_SETTINGS_UPGRADES: readonly SavedSettingsUpgrade[] = [
  counterValueTickerToLedgerId,
  dropSupportedCounterValues,
  sentryLogsToCrashReporting,
  dropSidebarCollapsed,
];

export function upgradeSavedSettings<Saved extends SavedSettings>(saved: Saved): Saved {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return SAVED_SETTINGS_UPGRADES.reduce<SavedSettings>(
    (current, step) => step.upgrade(current),
    saved,
  ) as Saved;
}
