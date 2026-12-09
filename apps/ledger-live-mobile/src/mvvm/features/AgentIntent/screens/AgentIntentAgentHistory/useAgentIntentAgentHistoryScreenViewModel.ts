import { useCallback } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AgentHistoryProps } from "@features/flow-agent-intent-agent-detail";
import { ScreenName } from "~/const";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";
import type { AgentIntentNavigatorParamList } from "../../types";

type Props = NativeStackScreenProps<
  AgentIntentNavigatorParamList,
  ScreenName.AgentIntentAgentHistory
>;

export function useAgentIntentAgentHistoryScreenViewModel(): AgentHistoryProps {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const trackUsdRates = useTrackUsdRates();

  const onOpenIntent = useCallback<AgentHistoryProps["onOpenIntent"]>(
    intentId => navigation.navigate(ScreenName.AgentIntentRequest, { intentId }),
    [navigation],
  );

  return { agentPubkey: params.agentPubkey, onOpenIntent, trackUsdRates };
}
