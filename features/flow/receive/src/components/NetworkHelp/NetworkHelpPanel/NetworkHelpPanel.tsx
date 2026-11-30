import React from "react";
import type { NetworkHelpPanelProps } from "./NetworkHelpPanel.types";
import { NetworkHelpPanelView } from "./NetworkHelpPanelView";
import { useNetworkHelpPanelViewModel } from "./useNetworkHelpPanelViewModel";

/** "How to select the network?": the body, under a header the host gives. */
export function NetworkHelpPanel(props: NetworkHelpPanelProps) {
  return <NetworkHelpPanelView {...useNetworkHelpPanelViewModel(props)} />;
}
