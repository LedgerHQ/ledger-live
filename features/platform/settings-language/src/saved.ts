import type { SettingsLanguageState } from "./types";

export type SettingsLanguagePlatform = "desktop" | "mobile";

const SAVED_KEYS = {
  desktop: ["language", "locale", "region"],
  mobile: ["language", "locale", "languageIsSetByUser"],
} as const satisfies Record<SettingsLanguagePlatform, readonly (keyof SettingsLanguageState)[]>;

export function settingsLanguageSavedKeys(platform: SettingsLanguagePlatform): string[] {
  return [...SAVED_KEYS[platform]];
}

export function settingsLanguageToSaved(
  state: SettingsLanguageState,
  platform: SettingsLanguagePlatform,
): Record<string, unknown> {
  return Object.fromEntries(SAVED_KEYS[platform].map(key => [key, state[key]]));
}

/** Reads the saved keys it knows, and ignores a value of the wrong type. */
export function settingsLanguageFromSaved(
  saved: Record<string, unknown>,
  platform: SettingsLanguagePlatform,
): Partial<SettingsLanguageState> {
  const restored: Partial<SettingsLanguageState> = {};
  for (const key of SAVED_KEYS[platform]) {
    const value = saved[key];
    if (key === "languageIsSetByUser") {
      if (typeof value === "boolean") restored[key] = value;
    } else if (typeof value === "string" || value === null) {
      restored[key] = value;
    }
  }
  return restored;
}
