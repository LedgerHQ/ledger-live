import React, { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AgentsProps } from "@features/flow-agent-intent-agents";
import { ScreenName } from "~/const";
import { AddAgentHeaderButton } from "../../components/AddAgentHeaderButton";
import { useAgentSetupPromptActions } from "../../hooks/useAgentSetupPromptActions";
import type { AgentIntentNavigatorParamList } from "../../types";

const renderAddAgentButton = () => <AddAgentHeaderButton />;

export function useAgentIntentAgentsScreenViewModel(): AgentsProps {
  const navigation = useNavigation<NativeStackNavigationProp<AgentIntentNavigatorParamList>>();

  const onOpenAgent = useCallback<AgentsProps["onOpenAgent"]>(
    (agentPubkey, name) => navigation.navigate(ScreenName.AgentIntentAgent, { agentPubkey, name }),
    [navigation],
  );
  const { agentAppUrl, onCopyPrompt, onHowItWorks } = useAgentSetupPromptActions();
  const onAddAgentAvailabilityChange = useCallback(
    (isAvailable: boolean) =>
      navigation.setOptions({ headerRight: isAvailable ? renderAddAgentButton : undefined }),
    [navigation],
  );

  return {
    agentAppUrl,
    onOpenAgent,
    onCopyPrompt,
    onHowItWorks,
    onAddAgentAvailabilityChange,
  };
}
