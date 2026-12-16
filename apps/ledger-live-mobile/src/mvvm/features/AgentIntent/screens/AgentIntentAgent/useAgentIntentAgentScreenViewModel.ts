import { useCallback, useMemo } from "react";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AgentDetailProps, RemoveAgentAccess } from "@features/flow-agent-intent-agent-detail";
import { ScreenName } from "~/const";
import { useRemoveAgentAccessStep } from "../../agents/useRemoveAgentAccessStep";
import { useAgentSetupPromptActions } from "../../hooks/useAgentSetupPromptActions";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";
import type { AgentIntentNavigatorParamList } from "../../types";

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntentAgent>;

export function useAgentIntentAgentScreenViewModel(injectedRemoveAgentAccess?: RemoveAgentAccess) {
  const removalStep = useRemoveAgentAccessStep();
  const removeAgentAccess = injectedRemoveAgentAccess ?? removalStep.removeAgentAccess;
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const trackUsdRates = useTrackUsdRates();
  const { onCopyPrompt } = useAgentSetupPromptActions();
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
  const onRemoved = useCallback(
    () => navigation.popTo(ScreenName.AgentIntent, {}, { merge: true }),
    [navigation],
  );
  const removal = useMemo(
    () => (removeAgentAccess ? { removeAgentAccess, onRemoved } : undefined),
    [removeAgentAccess, onRemoved],
  );

  const detail: AgentDetailProps = {
    agentPubkey: params.agentPubkey,
    onTitleChange,
    onOpenIntent,
    onViewHistory,
    onCopyPrompt,
    removal,
    trackUsdRates,
    headerHeight,
  };
  return { detail, deviceStep: removalStep.deviceStep };
}
