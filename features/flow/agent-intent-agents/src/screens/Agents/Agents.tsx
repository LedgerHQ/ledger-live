import React from "react";
import type { AgentsProps } from "./types";
import { AgentsView } from "./AgentsView";
import { useAgentsViewModel } from "./useAgentsViewModel";

export function Agents({ headerHeight = 0, ...props }: AgentsProps) {
  return <AgentsView {...useAgentsViewModel(props)} headerHeight={headerHeight} />;
}
