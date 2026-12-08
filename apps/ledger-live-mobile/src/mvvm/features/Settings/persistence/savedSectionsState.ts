import { settingsAssetManagementInitialState } from "@domain/entity-settings-asset-management";
import { settingsNotificationsInitialState } from "@domain/entity-settings-notifications";
import { settingsSecurityInitialState } from "@domain/entity-settings-security";
import type { State } from "~/reducers/types";

/** A state with every saved section at its defaults, for the tests of one section. */
export const savedSectionsState = (overrides: Record<string, unknown> = {}) =>
  ({
    settings: { theme: "dark" },
    settingsSecurity: settingsSecurityInitialState,
    settingsNotifications: settingsNotificationsInitialState,
    settingsAssetManagement: settingsAssetManagementInitialState,
    ...overrides,
  }) as unknown as State;
