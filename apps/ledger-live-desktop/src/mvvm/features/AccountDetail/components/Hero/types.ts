import type { AssetsByAction } from "@features/platform-quick-actions";
import type { AccountAsset } from "../../hooks/useAccountHeldAssets";

export type { AccountAsset };
export type AccountAssetsByAction = AssetsByAction<AccountAsset>;
