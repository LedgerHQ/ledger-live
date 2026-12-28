import { Category, ToolKind, type ToolMetadata } from "../../types";
export type { PredictionsToolProps } from "@devtools/predictions";

export const predictions: ToolMetadata = {
  label: "Predictions",
  category: Category.FEATURES_AND_FLOWS,
  owner: "Trading",
  kind: ToolKind.FEATURE,
  desc: "Inspect and reset what the Predictions onboarding stored, and preview the trading wallet setup.",
  loader: () => import("@devtools/predictions"),
};
