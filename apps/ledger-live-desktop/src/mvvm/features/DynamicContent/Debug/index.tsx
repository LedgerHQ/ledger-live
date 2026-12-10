import React from "react";
import type { BrazeToolsDialogProps } from "./BrazeToolsDialog.types";
import { BrazeToolsDialogView } from "./BrazeToolsDialogView";
import { useBrazeToolsDialogViewModel } from "./useBrazeToolsDialogViewModel";

/** The Braze content cards QA tool: a dialog the Debug settings and the legacy Developer page open. */
export default function BrazeToolsDialog(props: BrazeToolsDialogProps) {
  return <BrazeToolsDialogView {...useBrazeToolsDialogViewModel(props)} />;
}
