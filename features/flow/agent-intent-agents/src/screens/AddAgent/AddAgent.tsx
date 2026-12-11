import React from "react";
import type { AddAgentProps } from "./types";
import { AgentSetupPromptView } from "../../AgentSetupPromptView";
import { useAddAgentViewModel } from "./useAddAgentViewModel";

export function AddAgent(props: AddAgentProps) {
  return <AgentSetupPromptView {...useAddAgentViewModel(props)} />;
}
