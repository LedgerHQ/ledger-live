import { useCallback, useRef } from "react";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { agentIntentReviewerApi } from "@domain/api-agent-intent";
import type { AgentHistoryProps } from "@features/flow-agent-intent-agent-detail";
import { ScreenName } from "~/const";
import { useDispatch } from "~/context/hooks";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";
import type { AgentIntentNavigatorParamList } from "../../types";

type Props = NativeStackScreenProps<
  AgentIntentNavigatorParamList,
  ScreenName.AgentIntentAgentHistory
>;

const INTENT_LIST = { type: "AgentIntent", id: "LIST" } as const;

function useRefreshIntentsOnReturn() {
  const dispatch = useDispatch();
  const hasFocusedBefore = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (hasFocusedBefore.current)
        dispatch(agentIntentReviewerApi.util.invalidateTags([INTENT_LIST]));
      hasFocusedBefore.current = true;
    }, [dispatch]),
  );
}

export function useAgentIntentAgentHistoryScreenViewModel(): AgentHistoryProps {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const trackUsdRates = useTrackUsdRates();
  useRefreshIntentsOnReturn();

  const onOpenIntent = useCallback<AgentHistoryProps["onOpenIntent"]>(
    intentId => navigation.navigate(ScreenName.AgentIntentRequest, { intentId }),
    [navigation],
  );

  return { agentPubkey: params.agentPubkey, onOpenIntent, trackUsdRates };
}
