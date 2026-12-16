import React, { useCallback } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AgentsProps } from "@features/flow-agent-intent-agents";
import { AGENT_INTENT_SOURCE } from "@features/flow-agent-intent-entry-points";
import { ScreenName } from "~/const";
import { useSelector } from "~/context/hooks";
import { AddAgentHeaderButton } from "../../components/AddAgentHeaderButton";
import { useAgentSetupPromptActions } from "../../hooks/useAgentSetupPromptActions";
import { selectCanUseAgentIntentApi } from "../../identity/selectCanUseAgentIntentApi";
import type { AgentIntentNavigatorParamList } from "../../types";

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntent>;

const renderAddAgentButton = () => <AddAgentHeaderButton />;

export function useAgentIntentAgentsScreenViewModel(): AgentsProps {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const isTabRoot = params?.source === AGENT_INTENT_SOURCE.navBar;
  const canListAgents = useSelector(selectCanUseAgentIntentApi);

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
  const onClose = useCallback(() => navigation.goBack(), [navigation]);

  return {
    canListAgents,
    agentAppUrl,
    onOpenAgent,
    onCopyPrompt,
    onHowItWorks,
    onAddAgentAvailabilityChange,
    onClose: isTabRoot ? undefined : onClose,
  };
}
