import type { UnknownAction } from "@reduxjs/toolkit";
import {
  restoreSettingsAssetManagement,
  SETTINGS_ASSET_MANAGEMENT_SAVED_KEYS,
  settingsAssetManagementFromSaved,
  settingsAssetManagementToSaved,
} from "@domain/entity-settings-asset-management";
import {
  restoreSettingsPrivacy,
  settingsPrivacyFromSaved,
  settingsPrivacySavedKeys,
  settingsPrivacyToSaved,
} from "@features/platform-settings-privacy";
import {
  restoreSettingsCurrency,
  settingsCurrencyFromSaved,
  settingsCurrencySavedKeys,
  settingsCurrencyToSaved,
} from "@features/platform-settings-currency";
import {
  restoreSettingsLanguage,
  settingsLanguageFromSaved,
  settingsLanguageSavedKeys,
  settingsLanguageToSaved,
} from "@features/platform-settings-language";
import {
  restoreSettingsTheme,
  settingsThemeFromSaved,
  settingsThemeSavedKeys,
  settingsThemeToSaved,
} from "@features/platform-settings-theme";
import {
  restoreSettingsSecurity,
  settingsSecurityFromSaved,
  settingsSecuritySavedKeys,
  settingsSecurityToSaved,
} from "@domain/entity-settings-security";
import type { State } from "~/renderer/reducers";
import type { SettingsState } from "~/renderer/reducers/settings";

type SavedSettings = Record<string, unknown>;

/**
 * A group of settings owned by a package. Saved in the same `settings` blob as the legacy
 * settings, under its own keys, so the file stays readable by the version before.
 */
export type SavedSettingsSection = Readonly<{
  /** Saved keys of the section, the only ones `restore` receives. */
  keys: readonly string[];
  /** The slice of the store holding the section; its identity changing triggers a save. */
  selectSlice: (state: State) => unknown;
  toSaved: (slice: unknown) => SavedSettings;
  restore: (saved: SavedSettings) => UnknownAction;
}>;

function savedSettingsSection<Slice>(
  section: Readonly<{
    keys: readonly string[];
    selectSlice: (state: State) => Slice;
    toSaved: (slice: Slice) => SavedSettings;
    restore: (saved: SavedSettings) => UnknownAction;
  }>,
): SavedSettingsSection {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return { ...section, toSaved: slice => section.toSaved(slice as Slice) };
}

const SECURITY_FIELDS = ["hideBalance", "mevProtection", "autoLockTimeout"] as const;

const securitySection = savedSettingsSection({
  keys: settingsSecuritySavedKeys(SECURITY_FIELDS),
  selectSlice: state => state.settingsSecurity,
  toSaved: slice => settingsSecurityToSaved(slice, SECURITY_FIELDS),
  restore: saved => restoreSettingsSecurity(settingsSecurityFromSaved(saved)),
});

const assetManagementSection = savedSettingsSection({
  keys: SETTINGS_ASSET_MANAGEMENT_SAVED_KEYS,
  selectSlice: state => state.settingsAssetManagement,
  toSaved: settingsAssetManagementToSaved,
  restore: saved => restoreSettingsAssetManagement(settingsAssetManagementFromSaved(saved)),
});

const privacySection = savedSettingsSection({
  keys: settingsPrivacySavedKeys("desktop"),
  selectSlice: state => state.settingsPrivacy,
  toSaved: slice => settingsPrivacyToSaved(slice, "desktop"),
  restore: saved => restoreSettingsPrivacy(settingsPrivacyFromSaved(saved, "desktop")),
});

const themeSection = savedSettingsSection({
  keys: settingsThemeSavedKeys("desktop"),
  selectSlice: state => state.settingsTheme,
  toSaved: slice => settingsThemeToSaved(slice, "desktop"),
  restore: saved => restoreSettingsTheme(settingsThemeFromSaved(saved, "desktop")),
});

const languageSection = savedSettingsSection({
  keys: settingsLanguageSavedKeys("desktop"),
  selectSlice: state => state.settingsLanguage,
  toSaved: slice => settingsLanguageToSaved(slice, "desktop"),
  restore: saved => restoreSettingsLanguage(settingsLanguageFromSaved(saved, "desktop")),
});

const currencySection = savedSettingsSection({
  keys: settingsCurrencySavedKeys(),
  selectSlice: state => state.settingsCurrency,
  toSaved: settingsCurrencyToSaved,
  restore: saved => restoreSettingsCurrency(settingsCurrencyFromSaved(saved)),
});

export const SAVED_SETTINGS_SECTIONS: readonly SavedSettingsSection[] = [
  securitySection,
  assetManagementSection,
  privacySection,
  themeSection,
  languageSection,
  currencySection,
];

export function composeSavedSettings(
  state: State,
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
): SettingsState {
  return sections.reduce<SettingsState>(
    (saved, section) => ({ ...saved, ...section.toSaved(section.selectSlice(state)) }),
    { ...state.settings },
  );
}

export function splitSavedSettings<Saved extends SavedSettings>(
  saved: Saved,
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
): Readonly<{ legacy: Saved; sectionActions: UnknownAction[] }> {
  if (sections.length === 0) return { legacy: saved, sectionActions: [] };
  const sectionKeys = new Set(sections.flatMap(section => section.keys));
  const legacy = Object.fromEntries(Object.entries(saved).filter(([key]) => !sectionKeys.has(key)));
  const sectionActions = sections.map(section =>
    section.restore(
      Object.fromEntries(section.keys.filter(key => key in saved).map(key => [key, saved[key]])),
    ),
  );
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return { legacy: legacy as Saved, sectionActions };
}

export function savedSettingsChanged(
  prev: State,
  next: State,
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
): boolean {
  return (
    prev.settings !== next.settings ||
    sections.some(section => section.selectSlice(prev) !== section.selectSlice(next))
  );
}
