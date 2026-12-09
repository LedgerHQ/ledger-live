import React from "react";
import type { PowerOnSheetProps } from "./PowerOnSheet.types";
import { PowerOnSheetView } from "./PowerOnSheetView";
import { usePowerOnSheetViewModel } from "./usePowerOnSheetViewModel";

export function PowerOnSheet(props: PowerOnSheetProps) {
  return <PowerOnSheetView {...usePowerOnSheetViewModel(props)} />;
}
