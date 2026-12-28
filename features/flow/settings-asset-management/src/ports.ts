import type { SettingsPort } from "@features/flow-settings";
import type {
  AssetManagementSettingsValues,
  AssetManagementUpdate,
  CryptoAsset,
  HiddenTokenGroup,
} from "./types";

/** What a change of an Asset management setting does in the app. One method per setting. */
export type AssetManagementSideEffects = Readonly<{
  setHideEmptyTokenAccounts(value: boolean): void;
  setFilterTokenOperationsZeroAmount(value: boolean): void;
}>;

/** The crypto assets of the user's accounts, and the changes of their settings. */
export type CryptoAssetsPort = Readonly<{
  assets: readonly CryptoAsset[];
  setConfirmations(assetId: string, value: number): void;
  setUnit(assetId: string, unitId: string): void;
}>;

/**
 * The port the app provides to the Asset management section: its values, its changes, the
 * hidden tokens the app loads from its store, and the crypto assets settings when the app has them.
 */
export type AssetManagementSettingsPort = SettingsPort<
  AssetManagementSettingsValues,
  AssetManagementUpdate
> &
  Readonly<{
    hiddenTokens: readonly HiddenTokenGroup[];
    showToken(tokenId: string): void;
    openHiddenAssets?(): void;
    onHiddenTokensClosed?(): void;
    cryptoAssets?: CryptoAssetsPort;
  }>;
