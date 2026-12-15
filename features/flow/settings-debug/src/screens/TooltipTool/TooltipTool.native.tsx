import React from "react";
import type { TooltipToolProps } from "./TooltipTool.types";
import { TooltipToolView } from "./TooltipToolView";
import { useTooltipToolViewModel } from "./useTooltipToolViewModel";

export function TooltipTool(props: TooltipToolProps) {
  return <TooltipToolView {...useTooltipToolViewModel(props)} />;
}
