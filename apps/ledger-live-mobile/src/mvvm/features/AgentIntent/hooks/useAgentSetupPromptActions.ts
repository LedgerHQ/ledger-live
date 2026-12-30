import { useCallback } from "react";
import { Linking } from "react-native";
import { copyToClipboard } from "@shared/clipboard";
import { useToastsActions } from "~/actions/toast";
import { useTranslation } from "~/context/Locale";
import { urls } from "~/utils/urls";

export function useAgentSetupPromptActions() {
  const { t } = useTranslation();
  const { pushToast } = useToastsActions();
  const onCopyPrompt = useCallback(
    async (prompt: string) => {
      if (!(await copyToClipboard(prompt))) return false;
      pushToast({
        id: "agent-intent-prompt-copied",
        type: "success",
        icon: "success",
        title: t("agentIntent.hub.promptCopied"),
      });
      return true;
    },
    [pushToast, t],
  );
  const onHowItWorks = useCallback(() => {
    void Linking.openURL(urls.agentIntentSetup);
  }, []);
  return { agentAppUrl: urls.agentIntentApp, onCopyPrompt, onHowItWorks };
}
