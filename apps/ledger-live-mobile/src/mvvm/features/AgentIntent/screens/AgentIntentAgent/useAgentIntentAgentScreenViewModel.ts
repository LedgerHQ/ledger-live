import { useCallback } from "react";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AgentDetailProps } from "@features/flow-agent-intent-agent-detail";
import { ScreenName } from "~/const";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";
import type { AgentIntentNavigatorParamList } from "../../types";

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntentAgent>;

export function useAgentIntentAgentScreenViewModel(): AgentDetailProps {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const trackUsdRates = useTrackUsdRates();
  const headerHeight = useHeaderHeight();

  const onTitleChange = useCallback(
    (title: string) => navigation.setOptions({ title }),
    [navigation],
  );
  const onOpenIntent = useCallback<AgentDetailProps["onOpenIntent"]>(
    intentId => navigation.navigate(ScreenName.AgentIntentRequest, { intentId }),
    [navigation],
  );
  const onViewHistory = useCallback(
    () =>
      navigation.navigate(ScreenName.AgentIntentAgentHistory, { agentPubkey: params.agentPubkey }),
    [navigation, params.agentPubkey],
  );

  return {
    agentPubkey: params.agentPubkey,
    onTitleChange,
    onOpenIntent,
    onViewHistory,
    trackUsdRates,
    headerHeight,
  };
}
