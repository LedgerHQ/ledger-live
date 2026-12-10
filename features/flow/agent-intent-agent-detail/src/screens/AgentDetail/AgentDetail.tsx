import React from "react";
import type { AgentDetailProps } from "./types";
import { AgentDetailView } from "./AgentDetailView";
import { useAgentDetailViewModel } from "./useAgentDetailViewModel";

export function AgentDetail({ headerHeight = 0, ...props }: AgentDetailProps) {
  return <AgentDetailView {...useAgentDetailViewModel(props)} headerHeight={headerHeight} />;
}
