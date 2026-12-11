import React from "react";
import type { LottieToolProps } from "./LottieTool.types";
import { LottieToolView } from "./LottieToolView";
import { useLottieToolViewModel } from "./useLottieToolViewModel";

export function LottieTool(props: LottieToolProps) {
  return <LottieToolView {...useLottieToolViewModel(props)} />;
}
