import type { CryptoAsset } from "../../types";

export type AssetSettingsListProps = Readonly<{
  assets: readonly CryptoAsset[];
  onSelectAsset: (assetId: string) => void;
  testID?: string;
}>;
