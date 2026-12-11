import React from "react";
import type { AgentsProps } from "./types";
import { AgentsView } from "./AgentsView";
import { useAgentsViewModel } from "./useAgentsViewModel";

export function Agents(props: AgentsProps) {
  return <AgentsView {...useAgentsViewModel(props)} />;
}
