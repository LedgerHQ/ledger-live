import React from "react";
import type { PerformanceToolProps } from "./PerformanceTool.types";
import { PerformanceToolView } from "./PerformanceToolView";
import { usePerformanceToolViewModel } from "./usePerformanceToolViewModel";

export function PerformanceTool(props: PerformanceToolProps) {
  return <PerformanceToolView {...usePerformanceToolViewModel(props)} />;
}
