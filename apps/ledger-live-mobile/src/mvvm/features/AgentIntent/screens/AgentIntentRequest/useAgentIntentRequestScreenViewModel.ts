import { useCallback } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { IntentRequestProps } from "@features/flow-agent-intent-review";
import { ScreenName } from "~/const";
import type { AgentIntentNavigatorParamList } from "../../types";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";

const doNothing = () => undefined;

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntentRequest>;

export function useAgentIntentRequestScreenViewModel(): IntentRequestProps {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const trackUsdRates = useTrackUsdRates();

  const onTitleChange = useCallback(
    (title: string) => navigation.setOptions({ title }),
    [navigation],
  );

  return {
    intentId: params.intentId,
    onTitleChange,
    onReview: doNothing,
    onReject: doNothing,
    trackUsdRates,
  };
}
