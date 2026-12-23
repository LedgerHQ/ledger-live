import { useCallback, useLayoutEffect, useMemo } from "react";
import { useHeaderHeight } from "@react-navigation/elements";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSharedValue } from "react-native-reanimated";
import type { AgentDetailProps } from "@features/flow-agent-intent-agent-detail";
import type { LumenNativeStackNavigationOptions } from "LLM/components/Navigation";
import { ScreenName } from "~/const";
import { collapsingAgentTitle, collapsingBackButton } from "../../components/AgentTopBar";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";
import type { AgentIntentNavigatorParamList } from "../../types";

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntentAgent>;

export function useAgentIntentAgentScreenViewModel(): AgentDetailProps {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const trackUsdRates = useTrackUsdRates();
  const headerHeight = useHeaderHeight();
  const scrollY = useSharedValue(0);
  const isFocused = useIsFocused();
  // The bar renders it as a component: another function would remount the button.
  const backButton = useMemo(() => collapsingBackButton(scrollY), [scrollY]);

  useLayoutEffect(() => {
    const options: LumenNativeStackNavigationOptions = { lumenNavBar: backButton };
    navigation.setOptions(options);
  }, [navigation, backButton]);
  const onTitleChange = useCallback<AgentDetailProps["onTitleChange"]>(
    (title, iconRef) => {
      const options: LumenNativeStackNavigationOptions = {
        title,
        lumenNavBar: { ...backButton, ...collapsingAgentTitle(scrollY, iconRef) },
      };
      navigation.setOptions(options);
    },
    [navigation, backButton, scrollY],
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
    scrollY,
    isFocused,
  };
}
