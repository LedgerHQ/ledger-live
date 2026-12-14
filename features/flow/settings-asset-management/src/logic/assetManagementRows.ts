/**
 * The rows of the Asset management section, in order. The same on both platforms. The crypto
 * assets rows show only when the app gives the user's assets; the settings of an asset only once
 * the user picks it.
 */
export const ASSET_MANAGEMENT_ROW_IDS = [
  "hideEmptyTokenAccounts",
  "filterTokenOperationsZeroAmount",
  "hiddenTokens",
  "cryptoAssets",
  "cryptoAssetConfirmations",
  "cryptoAssetUnit",
] as const;

export type AssetManagementRowId = (typeof ASSET_MANAGEMENT_ROW_IDS)[number];
