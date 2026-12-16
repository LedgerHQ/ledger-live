import type { AddAgentProps } from "@features/flow-agent-intent-agents";
import { useAgentSetupPromptActions } from "../../hooks/useAgentSetupPromptActions";

export function useAgentIntentAddAgentScreenViewModel(): AddAgentProps {
  return useAgentSetupPromptActions();
}
