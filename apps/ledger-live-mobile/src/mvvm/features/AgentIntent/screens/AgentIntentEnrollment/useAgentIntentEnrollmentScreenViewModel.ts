import { useCallback } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  type AgentEnrollmentPort,
  type AgentEnrollmentProps,
  previewAgentLink,
} from "@features/flow-agent-intent-agents";
import { ScreenName } from "~/const";
import type { AgentIntentNavigatorParamList } from "../../types";

type Props = NativeStackScreenProps<
  AgentIntentNavigatorParamList,
  ScreenName.AgentIntentEnrollment
>;

const AGENT_ENROLLMENT_PORT: AgentEnrollmentPort = {
  validateLink: search => previewAgentLink(search),
};

export function useAgentIntentEnrollmentScreenViewModel(): AgentEnrollmentProps {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();

  const onDone = useCallback(() => {
    navigation.popTo(ScreenName.AgentIntent, {});
  }, [navigation]);
  const onOpenAgent = useCallback<AgentEnrollmentProps["onOpenAgent"]>(
    (agentPubkey, name) => navigation.replace(ScreenName.AgentIntentAgent, { agentPubkey, name }),
    [navigation],
  );

  return { search: params ?? {}, port: AGENT_ENROLLMENT_PORT, onDone, onOpenAgent };
}
