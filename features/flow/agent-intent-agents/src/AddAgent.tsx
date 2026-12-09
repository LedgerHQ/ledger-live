import React from "react";
import { useTranslation } from "@shared/i18n";
import { buildAgentSetupPrompt } from "./agentSetupPrompt";
import { AgentSetupPromptView } from "./AgentSetupPromptView";

export type AddAgentProps = Readonly<{
  agentAppUrl: string;
  onCopyPrompt: (prompt: string) => void;
  onHowItWorks: () => void;
}>;

export function AddAgent({ agentAppUrl, onCopyPrompt, onHowItWorks }: AddAgentProps) {
  const { t } = useTranslation();
  const prompt = buildAgentSetupPrompt(agentAppUrl);
  return (
    <AgentSetupPromptView
      title={t("agentIntent.hub.register")}
      prompt={prompt}
      onCopyPrompt={() => onCopyPrompt(prompt)}
      onHowItWorks={onHowItWorks}
      testID="agent-intent-add-agent-prompt"
    />
  );
}
