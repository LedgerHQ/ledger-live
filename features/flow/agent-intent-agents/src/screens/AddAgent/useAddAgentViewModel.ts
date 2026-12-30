import type { AddAgentProps, AddAgentViewProps } from "./types";
import { buildAgentSetupPrompt } from "../../agentSetupPrompt";

export function useAddAgentViewModel({
  isOpen,
  onClose,
  agentAppUrl,
  onCopyPrompt,
}: AddAgentProps): AddAgentViewProps {
  const prompt = buildAgentSetupPrompt(agentAppUrl);
  return {
    isOpen,
    onClose,
    prompt,
    onCopyPrompt: async () => {
      if (await onCopyPrompt(prompt)) onClose();
    },
  };
}
