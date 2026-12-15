import React from "react";
import type { AgentHistoryProps } from "./types";
import { AgentHistoryView } from "./AgentHistoryView";
import { useAgentHistoryViewModel } from "./useAgentHistoryViewModel";

export function AgentHistory(props: AgentHistoryProps) {
  return <AgentHistoryView {...useAgentHistoryViewModel(props)} />;
}
