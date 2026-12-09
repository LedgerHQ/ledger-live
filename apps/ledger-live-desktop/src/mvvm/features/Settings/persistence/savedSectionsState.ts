import { settingsAssetManagementInitialState } from "@domain/entity-settings-asset-management";

import { settingsPrivacyInitialState } from "@features/platform-settings-privacy";
import { settingsSecurityInitialState } from "@domain/entity-settings-security";
import type { State } from "~/renderer/reducers";

/** A state with every saved section at its defaults, for the tests of one section. */
export const savedSectionsState = (overrides: Record<string, unknown> = {}) =>
  ({
    settings: { theme: "dark" },
    settingsSecurity: settingsSecurityInitialState,

    settingsAssetManagement: settingsAssetManagementInitialState,
    settingsPrivacy: settingsPrivacyInitialState,
    ...overrides,
  }) as unknown as State;
