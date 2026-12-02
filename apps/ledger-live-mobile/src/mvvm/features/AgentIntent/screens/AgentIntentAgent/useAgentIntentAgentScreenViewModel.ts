import { useCallback } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AgentDetailProps } from "@features/flow-agent-intent-hub";
import { ScreenName } from "~/const";
import { useFormatDate } from "~/hooks/useDateFormatter";
import type { AgentIntentNavigatorParamList } from "../../types";

const doNothing = () => undefined;

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntentAgent>;

export function useAgentIntentAgentScreenViewModel(): AgentDetailProps {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const formatDate = useFormatDate();

  const onTitleChange = useCallback(
    (title: string) => navigation.setOptions({ title }),
    [navigation],
  );

  return {
    agentPubkey: params.agentPubkey,
    formatDate,
    onTitleChange,
    onOpenIntent: doNothing,
    onOpenTips: doNothing,
    onEditDescription: doNothing,
    onViewHistory: doNothing,
  };
}
