import React from "react";
import type { SwapToolProps } from "./SwapTool.types";
import { SwapToolView } from "./SwapToolView";
import { useSwapToolViewModel } from "./useSwapToolViewModel";

export function SwapTool(props: SwapToolProps) {
  return <SwapToolView {...useSwapToolViewModel(props)} />;
}
