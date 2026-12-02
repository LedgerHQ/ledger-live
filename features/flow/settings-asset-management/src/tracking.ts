import {
  SETTINGS_TRACKING_PAGES,
  trackSettingsButton,
  trackSettingsToggle,
} from "@features/flow-settings";
import type { AssetManagementPlatform, AssetManagementSettingsValues } from "./types";

/** An event the section sends each time its state changes. `id` keeps the event across renders. */
export type AssetManagementStateEvent = Readonly<{
  id: string;
  event: string;
  properties?: Readonly<Record<string, unknown>>;
}>;

type TrackedState = AssetManagementSettingsValues & Readonly<{ isHiddenTokensOpen: boolean }>;

/**
 * The events the legacy desktop Accounts screen sends when a toggle or the hidden tokens list
 * changes. The mobile screen never sent them.
 */
export function getAssetManagementStateEvents(
  { hideEmptyTokenAccounts, filterTokenOperationsZeroAmount, isHiddenTokensOpen }: TrackedState,
  platform: AssetManagementPlatform,
): readonly AssetManagementStateEvent[] {
  if (platform === "mobile") return [];

  return [
    {
      id: "hideEmptyTokenAccounts",
      event: hideEmptyTokenAccounts
        ? "hideEmptyTokenAccountsEnabled"
        : "hideEmptyTokenAccountsDisabled",
    },
    {
      id: "filterTokenOperationsZeroAmount",
      event: filterTokenOperationsZeroAmount
        ? "filterTokenOperationsZeroAmountEnabled"
        : "filterTokenOperationsZeroAmountDisabled",
    },
    {
      id: "hiddenTokens",
      event: "BlacklistedTokens dropdown",
      properties: { opened: isHiddenTokensOpen },
    },
  ];
}

const MOBILE_TOGGLES: Readonly<Record<keyof AssetManagementSettingsValues, string>> = {
  hideEmptyTokenAccounts: "hide empty token accounts",
  filterTokenOperationsZeroAmount: "hide zero value token transactions",
};

/** The `toggle_clicked` of the tracking plan, sent on mobile only. */
export function trackAssetManagementToggle(
  key: keyof AssetManagementSettingsValues,
  enabled: boolean,
  platform: AssetManagementPlatform,
): void {
  if (platform !== "mobile") return;
  trackSettingsToggle({
    toggle: MOBILE_TOGGLES[key],
    enabled,
    page: SETTINGS_TRACKING_PAGES.assetManagement,
  });
}

/** The `button_clicked` of the tracking plan, sent on mobile only. */
export function trackManageHiddenTokens(platform: AssetManagementPlatform): void {
  if (platform !== "mobile") return;
  trackSettingsButton({
    button: "manage hidden tokens",
    page: SETTINGS_TRACKING_PAGES.assetManagement,
  });
}
