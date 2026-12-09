import React, { useCallback } from "react";
import { Linking } from "react-native";
import { AddAgent } from "@features/flow-agent-intent-agents";
import { copyToClipboard } from "@shared/clipboard";
import SafeAreaView from "~/components/SafeAreaView";
import { urls } from "~/utils/urls";

export function AgentIntentAddAgentScreen() {
  const onCopyPrompt = useCallback((prompt: string) => {
    void copyToClipboard(prompt);
  }, []);
  const onHowItWorks = useCallback(() => {
    void Linking.openURL(urls.agentIntentSetup);
  }, []);

  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <AddAgent
        agentAppUrl={urls.agentIntentApp}
        onCopyPrompt={onCopyPrompt}
        onHowItWorks={onHowItWorks}
      />
    </SafeAreaView>
  );
}
