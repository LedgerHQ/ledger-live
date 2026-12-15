import { Category, ToolKind, type ToolMetadata } from "../../types";

export type { ToastsToolProps } from "@devtools/toasts";

export const toasts: ToolMetadata = {
  label: "Toasts",
  kind: ToolKind.TOOL,
  category: Category.PLAYGROUND,
  owner: "Wallet XP",
  desc: "Trigger every desktop toast case to test it by hand",
  loader: () => import("@devtools/toasts"),
  platform: "web",
};
