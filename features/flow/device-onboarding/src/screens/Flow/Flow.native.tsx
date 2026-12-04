import React from "react";
import type { FlowScreenProps } from "./types";
import { FlowView } from "./FlowView";
import { useFlowViewModel } from "./useFlowViewModel";

export function FlowScreen({ model }: FlowScreenProps) {
  return <FlowView {...useFlowViewModel(model)} />;
}
