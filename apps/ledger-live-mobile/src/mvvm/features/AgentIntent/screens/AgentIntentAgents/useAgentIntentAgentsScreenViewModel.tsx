import React, { useCallback, useState } from "react";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AddAgentProps, AgentsProps } from "@features/flow-agent-intent-agents";
import { AGENT_INTENT_SOURCE } from "@features/flow-agent-intent-entry-points";
import { App18IdentitySeedMismatchError } from "@features/platform-agent-intent";
import { ScreenName } from "~/const";
import { useSelector } from "~/context/hooks";
import { useTranslation } from "~/context/Locale";
import { AddAgentHeaderButton } from "../../components/AddAgentHeaderButton";
import { useAgentSetupPromptActions } from "../../hooks/useAgentSetupPromptActions";
import { selectCanUseAgentIntentApi } from "../../identity/selectCanUseAgentIntentApi";
import { useApp18IdentityStep } from "../../identity/useApp18IdentityStep";
import type { AgentIntentNavigatorParamList } from "../../types";

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntent>;

type AgentIntentAgentsScreenViewModel = Readonly<{ agents: AgentsProps; addAgent: AddAgentProps }>;

export function useAgentIntentAgentsScreenViewModel(): AgentIntentAgentsScreenViewModel {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const isTabRoot = params?.source === AGENT_INTENT_SOURCE.navBar;
  const headerHeight = useHeaderHeight();
  const { t } = useTranslation();
  const canListAgents = useSelector(selectCanUseAgentIntentApi);
  const { state: identityState, getState: getIdentityState, start } = useApp18IdentityStep();
  const onConnectLedger = useCallback<AgentsProps["onConnectLedger"]>(
    async attempt => {
      await start({ replaceStored: attempt === "new" });
      const state = getIdentityState();
      if (state.status === "ready") return "connected";
      if (state.status !== "failed") return "cancelled";
      return state.error instanceof App18IdentitySeedMismatchError ? "wrong-ledger" : "failed";
    },
    [start, getIdentityState],
  );

  const onOpenAgent = useCallback<AgentsProps["onOpenAgent"]>(
    (agentPubkey, name) => navigation.navigate(ScreenName.AgentIntentAgent, { agentPubkey, name }),
    [navigation],
  );
  const { agentAppUrl, onCopyPrompt, onHowItWorks } = useAgentSetupPromptActions();
  const [isAddAgentOpen, setIsAddAgentOpen] = useState(false);
  const onOpenAddAgent = useCallback(() => setIsAddAgentOpen(true), []);
  const onCloseAddAgent = useCallback(() => setIsAddAgentOpen(false), []);
  const onStatusChange = useCallback<AgentsProps["onStatusChange"]>(
    status =>
      navigation.setOptions({
        title: status === "empty" ? "" : t("agentIntent.title"),
        headerRight:
          status === "ready" ? () => <AddAgentHeaderButton onPress={onOpenAddAgent} /> : undefined,
      }),
    [navigation, onOpenAddAgent, t],
  );
  const onClose = useCallback(() => navigation.goBack(), [navigation]);

  return {
    agents: {
      canListAgents,
      isLoadingIdentity: identityState.status === "completing",
      onConnectLedger,
      agentAppUrl,
      onOpenAgent,
      onCopyPrompt,
      onHowItWorks,
      onStatusChange,
      onClose: isTabRoot ? undefined : onClose,
      headerHeight,
    },
    addAgent: { isOpen: isAddAgentOpen, onClose: onCloseAddAgent, agentAppUrl, onCopyPrompt },
  };
}
