import { Category, ToolKind, type ToolMetadata } from "../../types";
export type { AccountGateToolProps } from "@devtools/account-gate";

export const accountGate: ToolMetadata = {
  label: "Account gate",
  kind: ToolKind.ENTITY,
  category: Category.ACCOUNTS,
  owner: "Platform",
  desc: "The accountGate and assetGate kinds of each account: its gate and send gate, and per asset read its gate and receive gate.",
  loader: () => import("@devtools/account-gate"),
  platform: "web",
};
