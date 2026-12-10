import { useCallback } from "react";
import { Linking } from "react-native";
import { copyToClipboard } from "@shared/clipboard";
import { urls } from "~/utils/urls";

export function useAgentSetupPromptActions() {
  const onCopyPrompt = useCallback((prompt: string) => {
    void copyToClipboard(prompt);
  }, []);
  const onHowItWorks = useCallback(() => {
    void Linking.openURL(urls.agentIntentSetup);
  }, []);
  return { agentAppUrl: urls.agentIntentApp, onCopyPrompt, onHowItWorks };
}
