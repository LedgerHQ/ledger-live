import { Category, ToolKind, type ToolMetadata } from "../../types";
export type { AccountToolProps } from "@devtools/account";

export const account: ToolMetadata = {
  label: "Account",
  kind: ToolKind.TOOL,
  category: Category.ACCOUNTS,
  owner: "Platform",
  desc: "Every account entity for one selected account, each read on demand.",
  loader: () => import("@devtools/account"),
  platform: "web",
};
