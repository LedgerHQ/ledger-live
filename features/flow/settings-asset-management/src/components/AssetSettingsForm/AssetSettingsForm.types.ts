import type { AssetManagementLabels } from "../../copy/useAssetManagementLabels";
import type { AssetSettingsDraft } from "../../logic/assetSettingsDraft";
import type { CryptoAsset } from "../../types";

export type AssetSettingsFormProps = Readonly<{
  labels: AssetManagementLabels["assetSettings"];
  asset: CryptoAsset;
  draft: AssetSettingsDraft;
  hasInvalidConfirmations: boolean;
  canConfirm: boolean;
  onDraftChange: (patch: Partial<AssetSettingsDraft>) => void;
  onConfirm: () => void;
}>;
