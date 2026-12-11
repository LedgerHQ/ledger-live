import { Category, ToolKind, type ToolMetadata } from "../../types";
export type { AccountExistenceToolProps } from "@devtools/account-existence";

export const accountExistence: ToolMetadata = {
  label: "Account existence",
  kind: ToolKind.ENTITY,
  category: Category.ACCOUNTS,
  owner: "Platform",
  desc: "The accountExistence kind of each account: whether it was ever used.",
  loader: () => import("@devtools/account-existence"),
  platform: "web",
};
