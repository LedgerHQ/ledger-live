import {
  SETTINGS_TRACKING_PAGES,
  trackSettingChanged,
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

const CRYPTO_ASSET_SETTINGS = {
  confirmations: "number of confirmations",
  unit: "unit",
} as const;

/** The `setting_changed` of a crypto asset setting. */
export function trackCryptoAssetSettingChanged(
  setting: keyof typeof CRYPTO_ASSET_SETTINGS,
  value: string,
  previousValue: string,
): void {
  trackSettingChanged({
    setting: CRYPTO_ASSET_SETTINGS[setting],
    value,
    previousValue,
    page: SETTINGS_TRACKING_PAGES.assetManagement,
  });
}
