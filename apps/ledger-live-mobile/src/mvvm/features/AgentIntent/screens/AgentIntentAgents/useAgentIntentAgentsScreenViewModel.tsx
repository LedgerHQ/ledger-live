import React, { useCallback } from "react";
import { Linking } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AgentsProps } from "@features/flow-agent-intent-agents";
import { copyToClipboard } from "@shared/clipboard";
import { urls } from "~/utils/urls";
import { ScreenName } from "~/const";
import { AddAgentHeaderButton } from "../../components/AddAgentHeaderButton";
import type { AgentIntentNavigatorParamList } from "../../types";

const renderAddAgentButton = () => <AddAgentHeaderButton />;

export function useAgentIntentAgentsScreenViewModel(): AgentsProps {
  const navigation = useNavigation<NativeStackNavigationProp<AgentIntentNavigatorParamList>>();

  const onOpenAgent = useCallback<AgentsProps["onOpenAgent"]>(
    (agentPubkey, name) => navigation.navigate(ScreenName.AgentIntentAgent, { agentPubkey, name }),
    [navigation],
  );
  const onCopyPrompt = useCallback((prompt: string) => {
    void copyToClipboard(prompt);
  }, []);
  const onHowItWorks = useCallback(() => {
    void Linking.openURL(urls.agentIntentSetup);
  }, []);
  const onAddAgentAvailabilityChange = useCallback(
    (isAvailable: boolean) =>
      navigation.setOptions({ headerRight: isAvailable ? renderAddAgentButton : undefined }),
    [navigation],
  );

  return {
    agentAppUrl: urls.agentIntentApp,
    onOpenAgent,
    onCopyPrompt,
    onHowItWorks,
    onAddAgentAvailabilityChange,
  };
}
