import React from "react";
import type { NetworkToolProps } from "./NetworkTool.types";
import { NetworkToolView } from "./NetworkToolView";
import { useNetworkToolViewModel } from "./useNetworkToolViewModel";

export function NetworkTool(props: NetworkToolProps) {
  return <NetworkToolView {...useNetworkToolViewModel(props)} />;
}
