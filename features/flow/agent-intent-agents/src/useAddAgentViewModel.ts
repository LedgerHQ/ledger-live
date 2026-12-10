import { useTranslation } from "@shared/i18n";
import type { AddAgentProps } from "./AddAgent.types";
import { buildAgentSetupPrompt } from "./agentSetupPrompt";
import type { AgentSetupPromptViewProps } from "./AgentSetupPromptView";

export function useAddAgentViewModel({
  agentAppUrl,
  onCopyPrompt,
  onHowItWorks,
}: AddAgentProps): AgentSetupPromptViewProps {
  const { t } = useTranslation();
  const prompt = buildAgentSetupPrompt(agentAppUrl);
  return {
    title: t("agentIntent.hub.register"),
    prompt,
    onCopyPrompt: () => onCopyPrompt(prompt),
    onHowItWorks,
    testID: "agent-intent-add-agent-prompt",
  };
}
