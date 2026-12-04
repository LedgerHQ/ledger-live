import React from "react";
import type { AgentDetailProps } from "./AgentDetail.types";
import { AgentDetailView } from "./AgentDetailView";
import { useAgentDetailViewModel } from "./useAgentDetailViewModel";

export function AgentDetail(props: AgentDetailProps) {
  return <AgentDetailView {...useAgentDetailViewModel(props)} />;
}
