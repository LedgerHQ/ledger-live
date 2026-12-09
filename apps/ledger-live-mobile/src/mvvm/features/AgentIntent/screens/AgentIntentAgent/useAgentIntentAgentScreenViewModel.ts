import { useCallback, useState } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AgentDetailProps } from "@features/flow-agent-intent-agent-detail";
import { ScreenName } from "~/const";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";
import type { AgentIntentNavigatorParamList } from "../../types";
import {
  useAgentIntentAgentRemoval,
  type AgentRemovalSheet,
  type RemoveAgentAccess,
} from "./useAgentIntentAgentRemoval";

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntentAgent>;

export function useAgentIntentAgentScreenViewModel(
  removeAgentAccess?: RemoveAgentAccess,
): Readonly<{ detail: AgentDetailProps; removalSheet?: AgentRemovalSheet }> {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const trackUsdRates = useTrackUsdRates();
  const [name, setName] = useState(params.name ?? "");

  const onTitleChange = useCallback(
    (title: string) => {
      setName(title);
      navigation.setOptions({ title });
    },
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
  const onRemoved = useCallback(
    () => navigation.popTo(ScreenName.AgentIntent, {}, { merge: true }),
    [navigation],
  );
  const removal = useAgentIntentAgentRemoval({
    agentPubkey: params.agentPubkey,
    name,
    removeAgentAccess,
    onRemoved,
  });

  return {
    detail: {
      agentPubkey: params.agentPubkey,
      onTitleChange,
      onOpenIntent,
      onViewHistory,
      onRemove: removal.onRemove,
      trackUsdRates,
    },
    removalSheet: removal.sheet,
  };
}
