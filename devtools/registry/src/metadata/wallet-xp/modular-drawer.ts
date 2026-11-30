import { Category, ToolKind, type ToolMetadata } from "../../types";

export type { ModularDrawerToolProps } from "@devtools/modular-drawer";

export const modularDrawer: ToolMetadata = {
  label: "Modular Drawer",
  kind: ToolKind.FEATURE,
  category: Category.FEATURES_AND_FLOWS,
  owner: "Wallet XP",
  desc: "Open the Modular Drawer with a chosen configuration.",
  loader: () => import("@devtools/modular-drawer"),
};
