import React from "react";
import type { StartTourToolProps } from "./StartTourTool.types";
import { StartTourToolView } from "./StartTourToolView";
import { useStartTourToolViewModel } from "./useStartTourToolViewModel";

export function StartTourTool(props: StartTourToolProps) {
  return <StartTourToolView {...useStartTourToolViewModel(props)} />;
}
