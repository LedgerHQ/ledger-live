import { Category, ToolKind, type ToolMetadata } from "../../types";

export type { CryptoAssetsListToolProps } from "@devtools/crypto-assets-list";

export const cryptoAssetsList: ToolMetadata = {
  label: "Crypto assets list",
  kind: ToolKind.API,
  category: Category.APIS,
  owner: "Wallet XP",
  desc: "Browse the tokens the Crypto Assets List serves, by network family, with its pagination and output options.",
  loader: () => import("@devtools/crypto-assets-list"),
};
