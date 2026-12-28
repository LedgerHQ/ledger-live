export const ASSET_MANAGEMENT_ROW_IDS = [
  "hideEmptyTokenAccounts",
  "filterTokenOperationsZeroAmount",
  "hiddenTokens",
  "cryptoAssets",
] as const;

export type AssetManagementRowId = (typeof ASSET_MANAGEMENT_ROW_IDS)[number];
