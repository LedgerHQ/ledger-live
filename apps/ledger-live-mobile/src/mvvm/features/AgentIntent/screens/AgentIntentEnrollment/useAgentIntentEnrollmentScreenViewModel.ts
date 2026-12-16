import { useCallback } from "react";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AgentEnrollmentProps } from "@features/flow-agent-intent-agents";
import { ScreenName } from "~/const";
import { useAgentEnrollmentPort } from "../../agents/useAgentEnrollmentPort";
import type { AgentIntentNavigatorParamList } from "../../types";

type Props = NativeStackScreenProps<
  AgentIntentNavigatorParamList,
  ScreenName.AgentIntentEnrollment
>;

const NO_SEARCH = {};

export function useAgentIntentEnrollmentScreenViewModel() {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const search = params ?? NO_SEARCH;
  const headerHeight = useHeaderHeight();
  const { port, deviceStep, ledgerSyncActivationDrawer } = useAgentEnrollmentPort(search);

  const onDone = useCallback(() => {
    navigation.popTo(ScreenName.AgentIntent, {});
  }, [navigation]);
  const onClose = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else onDone();
  }, [navigation, onDone]);
  const onOpenAgent = useCallback<AgentEnrollmentProps["onOpenAgent"]>(
    (agentPubkey, name) => navigation.replace(ScreenName.AgentIntentAgent, { agentPubkey, name }),
    [navigation],
  );

  const enrollment: AgentEnrollmentProps = {
    search,
    port,
    onDone,
    onClose,
    onOpenAgent,
    headerHeight,
  };
  return { enrollment, deviceStep, ledgerSyncActivationDrawer };
}
