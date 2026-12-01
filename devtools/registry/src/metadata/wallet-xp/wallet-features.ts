import { Category, ToolKind, type ToolMetadata } from "../../types";

export type { WalletFeaturesToolProps } from "@devtools/wallet-features";

export const walletFeatures: ToolMetadata = {
  label: "Wallet Features",
  kind: ToolKind.FEATURE,
  category: Category.FEATURES_AND_FLOWS,
  owner: "Wallet XP",
  desc: "Toggle the Wallet 4.0 feature flag and its parameters.",
  loader: () => import("@devtools/wallet-features"),
};
