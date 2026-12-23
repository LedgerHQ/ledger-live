import { useCallback, useLayoutEffect } from "react";
import { useHeaderHeight } from "@react-navigation/elements";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSharedValue } from "react-native-reanimated";
import {
  type AgentEnrollmentPort,
  type AgentEnrollmentProps,
  previewAgentLink,
} from "@features/flow-agent-intent-agents";
import type { LumenNativeStackNavigationOptions } from "LLM/components/Navigation";
import { ScreenName } from "~/const";
import { collapsingBackButton } from "../../components/AgentTopBar";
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
  const headerHeight = useHeaderHeight();
  const scrollY = useSharedValue(0);
  const isFocused = useIsFocused();

  useLayoutEffect(() => {
    const options: LumenNativeStackNavigationOptions = {
      lumenNavBar: collapsingBackButton(scrollY),
    };
    navigation.setOptions(options);
  }, [navigation, scrollY]);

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

  return {
    search: params ?? {},
    port: AGENT_ENROLLMENT_PORT,
    onDone,
    onClose,
    onOpenAgent,
    headerHeight,
    scrollY,
    isFocused,
  };
}
