import { Category, ToolKind, type ToolMetadata } from "../../types";
export type { AccountStakingToolProps } from "@devtools/account-staking";

export const accountStaking: ToolMetadata = {
  label: "account-staking",
  kind: ToolKind.ENTITY,
  category: Category.ACCOUNTS,
  owner: "Wallet XP",
  desc: "The staking kind of each account: read it, see its summary, positions and read status.",
  loader: () => import("@devtools/account-staking"),
  platform: "web",
};
