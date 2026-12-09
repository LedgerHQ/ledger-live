import { useCallback, useMemo, useRef, useState } from "react";
import { Linking } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useGetAgentIntentQuery, useRejectAgentIntentMutation } from "@domain/api-agent-intent";
import { isPendingAgentIntentStatus } from "@domain/entity-agent-intent";
import { DeviceFlowFailureType, type DeviceFlowFailure } from "@ledgerhq/live-dmk-shared";
import {
  AGENT_INTENT_PAGE,
  getReviewTracking,
  trackIntentRejected,
  trackReviewClicked,
  trackSignCancelled,
  trackSignDeviceFailed,
  trackSignResult,
  transactionExplorerUrl,
  type AgentIntentReviewTracking,
  type DeviceErrorSource,
  type IntentRequestProps,
} from "@features/flow-agent-intent-review";
import type { AgentIntentSignIntentResult } from "@features/platform-intent-agent-intent-sign";
import { trackPage } from "@shared/analytics";
import { ScreenName } from "~/const";
import type { AgentIntentNavigatorParamList } from "../../types";
import {
  useAgentIntentSigningTarget,
  type AgentIntentSigningTarget,
} from "./useAgentIntentSigningTarget";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntentRequest>;

type SignDrawer = Readonly<{ target: AgentIntentSigningTarget; isOpen: boolean }>;

function deviceErrorSourceOf(failure: DeviceFlowFailure): DeviceErrorSource {
  return failure.failureType === DeviceFlowFailureType.UserRefusedOnDevice
    ? "device refused"
    : "device";
}

export type AgentIntentRequestScreenViewModel = Readonly<{
  request: IntentRequestProps;
  tracking: AgentIntentReviewTracking | undefined;
  signDrawer: SignDrawer | null;
  onSignOpenExplorer: (() => void) | undefined;
  onSignOpened: () => void;
  onSignFinish: (result: AgentIntentSignIntentResult) => void;
  onSignInitializationFailed: () => void;
  onSignCancel: (closedFailure: DeviceFlowFailure | null) => void;
  onSignDismissed: () => void;
}>;

export function useAgentIntentRequestScreenViewModel(): AgentIntentRequestScreenViewModel {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const { intentId } = params;
  const { data: record } = useGetAgentIntentQuery(intentId);
  const [rejectIntent] = useRejectAgentIntentMutation();
  const trackUsdRates = useTrackUsdRates();

  const tracking = record ? getReviewTracking(record) : undefined;
  const operation = record?.intent.type === "send" ? record.intent : undefined;
  const isActionable = record !== undefined && isPendingAgentIntentStatus(record.status);
  const target = useAgentIntentSigningTarget(operation);
  const signableTarget = isActionable && operation ? target : undefined;

  const [signDrawer, setSignDrawer] = useState<SignDrawer | null>(null);
  const [submittedTransactionId, setSubmittedTransactionId] = useState<string>();
  const isSubmittedRef = useRef(false);
  const isSigningRef = useRef(false);

  const onTitleChange = useCallback(
    (title: string) => navigation.setOptions({ title }),
    [navigation],
  );
  const onOpenUrl = useCallback((url: string) => {
    void Linking.openURL(url);
  }, []);

  const onReview = useCallback(() => {
    if (!signableTarget) return;
    if (tracking) trackReviewClicked(tracking);
    isSubmittedRef.current = false;
    isSigningRef.current = true;
    setSignDrawer({ target: signableTarget, isOpen: true });
  }, [signableTarget, tracking]);

  const onReject = useCallback(() => {
    if (!isActionable) return;
    rejectIntent(intentId)
      .unwrap()
      .then(
        () => {
          if (tracking) trackIntentRejected(tracking);
          navigation.goBack();
        },
        () => undefined,
      );
  }, [isActionable, rejectIntent, intentId, navigation, tracking]);

  const closeSignDrawer = useCallback(
    () => setSignDrawer(drawer => drawer && { ...drawer, isOpen: false }),
    [],
  );

  const onSignCancel = useCallback(
    (closedFailure: DeviceFlowFailure | null) => {
      const intent = tracking?.properties.intent;
      if (intent && isSigningRef.current) {
        if (closedFailure) trackSignDeviceFailed(intent, deviceErrorSourceOf(closedFailure));
        else trackSignCancelled(intent);
      }
      isSigningRef.current = false;
      closeSignDrawer();
    },
    [tracking, closeSignDrawer],
  );

  const onSignFinish = useCallback(
    (result: AgentIntentSignIntentResult) => {
      isSigningRef.current = false;
      if (tracking) trackSignResult(tracking.properties.intent, result);
      if (result.type !== "submitted") return;
      isSubmittedRef.current = true;
      setSubmittedTransactionId(result.transactionId);
    },
    [tracking],
  );

  const submittedExplorerUrl =
    record && submittedTransactionId
      ? transactionExplorerUrl(record, submittedTransactionId)
      : undefined;
  const onSignOpenExplorer = useMemo(
    () => (submittedExplorerUrl ? () => onOpenUrl(submittedExplorerUrl) : undefined),
    [submittedExplorerUrl, onOpenUrl],
  );

  const onSignOpened = useCallback(() => {
    if (!tracking) return;
    void trackPage({
      category: AGENT_INTENT_PAGE.approval,
      props: { intent: tracking.properties.intent },
    });
  }, [tracking]);

  const onSignInitializationFailed = useCallback(() => setSignDrawer(null), []);

  const onSignDismissed = useCallback(() => {
    setSignDrawer(null);
    if (isSubmittedRef.current) navigation.goBack();
  }, [navigation]);

  return {
    request: { intentId, onTitleChange, onReview, onReject, onOpenUrl, trackUsdRates },
    tracking,
    signDrawer,
    onSignOpenExplorer,
    onSignOpened,
    onSignFinish,
    onSignInitializationFailed,
    onSignCancel,
    onSignDismissed,
  };
}
