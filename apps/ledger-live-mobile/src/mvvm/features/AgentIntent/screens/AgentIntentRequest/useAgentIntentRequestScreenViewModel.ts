import { useCallback, useRef, useState } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useGetAgentIntentQuery, useRejectAgentIntentMutation } from "@domain/api-agent-intent";
import { isPendingAgentIntentStatus } from "@domain/entity-agent-intent";
import type { IntentRequestProps } from "@features/flow-agent-intent-review";
import type { AgentIntentSignIntentResult } from "@features/platform-intent-agent-intent-sign";
import { ScreenName } from "~/const";
import type { AgentIntentNavigatorParamList } from "../../types";
import {
  useAgentIntentSigningTarget,
  type AgentIntentSigningTarget,
} from "./useAgentIntentSigningTarget";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntentRequest>;

type SignDrawer = Readonly<{ target: AgentIntentSigningTarget; isOpen: boolean }>;

export type AgentIntentRequestScreenViewModel = Readonly<{
  request: IntentRequestProps;
  signDrawer: SignDrawer | null;
  onSignFinish: (result: AgentIntentSignIntentResult) => void;
  onSignInitializationFailed: () => void;
  onSignCancel: () => void;
  onSignDismissed: () => void;
}>;

export function useAgentIntentRequestScreenViewModel(): AgentIntentRequestScreenViewModel {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const { intentId } = params;
  const { data: record } = useGetAgentIntentQuery(intentId);
  const [rejectIntent] = useRejectAgentIntentMutation();
  const trackUsdRates = useTrackUsdRates();

  const operation = record?.intent.type === "send" ? record.intent : undefined;
  const isActionable = record !== undefined && isPendingAgentIntentStatus(record.status);
  const target = useAgentIntentSigningTarget(operation);
  const signableTarget = isActionable && operation ? target : undefined;

  const [signDrawer, setSignDrawer] = useState<SignDrawer | null>(null);
  const isSubmittedRef = useRef(false);

  const onTitleChange = useCallback(
    (title: string) => navigation.setOptions({ title }),
    [navigation],
  );

  const onReview = useCallback(() => {
    if (!signableTarget) return;
    isSubmittedRef.current = false;
    setSignDrawer({ target: signableTarget, isOpen: true });
  }, [signableTarget]);

  const onReject = useCallback(() => {
    if (!isActionable) return;
    rejectIntent(intentId)
      .unwrap()
      .then(
        () => navigation.goBack(),
        () => undefined,
      );
  }, [isActionable, rejectIntent, intentId, navigation]);

  const closeSignDrawer = useCallback(
    () => setSignDrawer(drawer => drawer && { ...drawer, isOpen: false }),
    [],
  );

  const onSignFinish = useCallback(
    (result: AgentIntentSignIntentResult) => {
      if (result.type !== "submitted") return;
      isSubmittedRef.current = true;
      const isBroadcastFailed = result.outcome === "failed";
      if (!isBroadcastFailed) closeSignDrawer();
    },
    [closeSignDrawer],
  );

  const onSignInitializationFailed = useCallback(() => setSignDrawer(null), []);

  const onSignDismissed = useCallback(() => {
    setSignDrawer(null);
    if (isSubmittedRef.current) navigation.goBack();
  }, [navigation]);

  return {
    request: { intentId, onTitleChange, onReview, onReject, trackUsdRates },
    signDrawer,
    onSignFinish,
    onSignInitializationFailed,
    onSignCancel: closeSignDrawer,
    onSignDismissed,
  };
}
