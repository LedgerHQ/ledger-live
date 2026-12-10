import { settingsAssetManagementInitialState } from "@domain/entity-settings-asset-management";

import { settingsPrivacyInitialState } from "@features/platform-settings-privacy";
import { settingsCurrencyInitialState } from "@features/platform-settings-currency";
import { settingsLanguageInitialState } from "@features/platform-settings-language";
import { settingsThemeInitialState } from "@features/platform-settings-theme";
import { settingsSecurityInitialState } from "@domain/entity-settings-security";
import type { State } from "~/renderer/reducers";

/** A state with every saved section at its defaults, for the tests of one section. */
export const savedSectionsState = (overrides: Record<string, unknown> = {}) =>
  ({
    settings: {},
    settingsTheme: settingsThemeInitialState,
    settingsLanguage: settingsLanguageInitialState,
    settingsCurrency: settingsCurrencyInitialState,
    settingsSecurity: settingsSecurityInitialState,

    settingsAssetManagement: settingsAssetManagementInitialState,
    settingsPrivacy: settingsPrivacyInitialState,
    ...overrides,
  }) as unknown as State;
