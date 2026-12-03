import type { UpdateOf } from "@features/flow-settings";

export type AssetManagementSettingsValues = Readonly<{
  hideEmptyTokenAccounts: boolean;
  filterTokenOperationsZeroAmount: boolean;
}>;

export type AssetManagementUpdate = UpdateOf<AssetManagementSettingsValues>;

export type HiddenToken = Readonly<{ id: string; name: string; ticker: string }>;

/** The hidden tokens of one network, the parent currency of the tokens. */
export type HiddenTokenGroup = Readonly<{
  network: Readonly<{ id: string; name: string }>;
  tokens: readonly HiddenToken[];
}>;

export type CryptoAssetUnit = Readonly<{ id: string; code: string }>;

/** Number of network confirmations before a transaction of the asset shows as confirmed. */
export type CryptoAssetConfirmations = Readonly<{ value: number; min: number; max: number }>;

/** A crypto asset of the user's accounts with its settings. */
export type CryptoAsset = Readonly<{
  id: string;
  name: string;
  ticker: string;
  /** Absent for the assets whose confirmations cannot be set. */
  confirmations?: CryptoAssetConfirmations;
  units: readonly CryptoAssetUnit[];
  unitId: string;
}>;
