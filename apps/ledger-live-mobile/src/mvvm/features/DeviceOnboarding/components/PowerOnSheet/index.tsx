import React from "react";
import { PowerOnSheetView } from "./PowerOnSheetView";
import { usePowerOnSheetViewModel, type PowerOnSheetProps } from "./usePowerOnSheetViewModel";

export type { PowerOnSheetProps };

export function PowerOnSheet(props: PowerOnSheetProps) {
  return <PowerOnSheetView {...usePowerOnSheetViewModel(props)} />;
}
