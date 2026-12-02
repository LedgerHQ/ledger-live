import {
  SETTINGS_TRACKING_PAGES,
  trackSettingsButton,
  trackSettingsToggle,
} from "@features/flow-settings";
import type { AssetManagementSettingsValues } from "./types";

const TOGGLES: Readonly<Record<keyof AssetManagementSettingsValues, string>> = {
  hideEmptyTokenAccounts: "hide empty token accounts",
  filterTokenOperationsZeroAmount: "hide zero value token transactions",
};

/** The `toggle_clicked` of the tracking plan. */
export function trackAssetManagementToggle(
  key: keyof AssetManagementSettingsValues,
  enabled: boolean,
): void {
  trackSettingsToggle({
    toggle: TOGGLES[key],
    enabled,
    page: SETTINGS_TRACKING_PAGES.assetManagement,
  });
}

/** The `button_clicked` of the tracking plan. */
export function trackManageHiddenTokens(): void {
  trackSettingsButton({
    button: "manage hidden tokens",
    page: SETTINGS_TRACKING_PAGES.assetManagement,
  });
}
