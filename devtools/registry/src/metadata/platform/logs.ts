import { Category, ToolKind, type ToolMetadata } from "../../types";
export type { LogsToolProps } from "@devtools/logs";

export const logs: ToolMetadata = {
  label: "Logs",
  kind: ToolKind.TOOL,
  category: Category.DEBUGGING,
  owner: "Platform",
  desc: "Read the logs file a user exported, or follow the logs of the running app",
  loader: () => import("@devtools/logs").then(({ Logs }) => ({ default: Logs })),
};
