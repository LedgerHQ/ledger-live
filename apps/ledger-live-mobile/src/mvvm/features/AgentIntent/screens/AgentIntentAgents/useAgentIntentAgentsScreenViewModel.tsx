import React, { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AgentsProps } from "@features/flow-agent-intent-hub";
import { copyToClipboard } from "@shared/clipboard";
import { useFormatDate } from "~/hooks/useDateFormatter";
import { AddAgentHeaderButton } from "../../components/AddAgentHeaderButton";
import type { AgentIntentNavigatorParamList } from "../../types";

const doNothing = () => undefined;
const renderAddAgentButton = () => <AddAgentHeaderButton />;

export function useAgentIntentAgentsScreenViewModel(): AgentsProps {
  const navigation = useNavigation<NativeStackNavigationProp<AgentIntentNavigatorParamList>>();
  const formatDate = useFormatDate();

  const onCopyPrompt = useCallback((prompt: string) => {
    void copyToClipboard(prompt);
  }, []);
  const onAddAgentAvailabilityChange = useCallback(
    (isAvailable: boolean) =>
      navigation.setOptions({ headerRight: isAvailable ? renderAddAgentButton : undefined }),
    [navigation],
  );

  return {
    formatDate,
    onOpenAgent: doNothing,
    onCopyPrompt,
    onHowItWorks: doNothing,
    onAddAgentAvailabilityChange,
  };
}
