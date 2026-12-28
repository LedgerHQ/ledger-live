import { useCallback, useEffect, useRef, useState } from "react";
import { Linking } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useGetAgentIntentQuery, useRejectAgentIntentMutation } from "@domain/api-agent-intent";
import {
  isPendingAgentIntentStatus,
  type AgentIntentRecord,
  type AgentIntentSendOperation,
  type AgentIntentSwapOperation,
} from "@domain/entity-agent-intent";
import { DeviceFlowFailureType, type DeviceFlowFailure } from "@ledgerhq/live-dmk-shared";
import {
  AGENT_INTENT_PAGE,
  getReviewTracking,
  trackIntentRejected,
  trackReviewClicked,
  trackSignCancelled,
  trackSignDeviceFailed,
  trackSignResult,
  type AgentIntentReviewTracking,
  type DeviceErrorSource,
  type IntentRequestProps,
} from "@features/flow-agent-intent-review";
import {
  APPROVAL_CONFIRMATION_REFRESH_MS,
  isDecidedByLiveQuote,
  SwapBlockedError,
  type SwapBlockReason,
  type SwapQuote,
} from "@features/platform-agent-intent/swap";
import type {
  AgentIntentSignIntentJobState,
  AgentIntentSignIntentResult,
} from "@features/platform-intent-agent-intent-sign";
import type { Account } from "@ledgerhq/types-live";
import { trackPage } from "@shared/analytics";
import { ScreenName } from "~/const";
import type { AgentIntentNavigatorParamList } from "../../types";
import {
  useAgentIntentSigningTarget,
  type AgentIntentSigningTarget,
} from "./useAgentIntentSigningTarget";
import { useTrackUsdRates } from "../../hooks/useTrackUsdRates";
import {
  useAgentIntentEstimatedFee,
  useAgentIntentEstimatedSwapFee,
} from "./useAgentIntentEstimatedFee";
import {
  LIVE_SWAP_QUOTE_REFRESH_MS,
  useAgentIntentLiveSwapQuote,
} from "./useAgentIntentLiveSwapQuote";
import { useAgentIntentSwapApproval, type SwapApprovalSheet } from "./useAgentIntentSwapApproval";

type Props = NativeStackScreenProps<AgentIntentNavigatorParamList, ScreenName.AgentIntentRequest>;

type SignDrawer = Readonly<{
  target: AgentIntentSigningTarget;
  swap: AgentIntentSwapOperation | undefined;
  isOpen: boolean;
}>;

function deviceErrorSourceOf(failure: DeviceFlowFailure): DeviceErrorSource {
  return failure.failureType === DeviceFlowFailureType.UserRefusedOnDevice
    ? "device refused"
    : "device";
}

export type AgentIntentRequestScreenViewModel = Readonly<{
  request: IntentRequestProps;
  tracking: AgentIntentReviewTracking | undefined;
  signDrawer: SignDrawer | null;
  approvalSheet: SwapApprovalSheet;
  onSignOpened: () => void;
  onSignJobStateChanged: (jobState: AgentIntentSignIntentJobState) => void;
  onSignFinish: (result: AgentIntentSignIntentResult) => void;
  onSignInitializationFailed: () => void;
  onSignCancel: (closedFailure: DeviceFlowFailure | null) => void;
  onSignDismissed: () => void;
}>;

type ReviewedIntent = Readonly<{
  tracking: AgentIntentReviewTracking | undefined;
  operation: AgentIntentSendOperation | AgentIntentSwapOperation | undefined;
  swap: AgentIntentSwapOperation | undefined;
  isActionable: boolean;
}>;

function reviewedIntentOf(record: AgentIntentRecord | undefined): ReviewedIntent {
  const intent = record?.intent;
  const operation = intent?.type === "send" || intent?.type === "swap" ? intent : undefined;
  return {
    tracking: record ? getReviewTracking(record) : undefined,
    operation,
    swap: operation?.type === "swap" ? operation : undefined,
    isActionable: record !== undefined && isPendingAgentIntentStatus(record.status),
  };
}

function useEstimatedFeeInBaseUnits(
  account: Account | undefined,
  { operation, isActionable }: ReviewedIntent,
  answeredQuote: SwapQuote | undefined,
): string | undefined {
  const sendFee = useAgentIntentEstimatedFee(
    account,
    isActionable && operation?.type === "send" ? operation : undefined,
  );
  const swapFee = useAgentIntentEstimatedSwapFee(
    account,
    isActionable && operation?.type === "swap" ? operation.sender : undefined,
    answeredQuote,
  );
  return operation?.type === "swap" ? swapFee : sendFee;
}

export function useAgentIntentRequestScreenViewModel(): AgentIntentRequestScreenViewModel {
  const navigation = useNavigation<Props["navigation"]>();
  const { params } = useRoute<Props["route"]>();
  const { intentId } = params;
  const { data: record } = useGetAgentIntentQuery(intentId);
  const [rejectIntent] = useRejectAgentIntentMutation();
  const trackUsdRates = useTrackUsdRates();

  const reviewed = reviewedIntentOf(record);
  const { tracking, operation, swap, isActionable } = reviewed;
  const target = useAgentIntentSigningTarget(operation);
  const signableTarget = isActionable && operation ? target : undefined;
  const reviewableSwap = isActionable ? swap : undefined;
  const [isAwaitingApproval, setIsAwaitingApproval] = useState(false);
  const { liveQuote, isFetching, refresh } = useAgentIntentLiveSwapQuote(
    reviewableSwap,
    signableTarget?.account,
    isAwaitingApproval ? APPROVAL_CONFIRMATION_REFRESH_MS : LIVE_SWAP_QUOTE_REFRESH_MS,
  );
  const answeredQuote = liveQuote?.status === "answered" ? liveQuote.quote : undefined;
  const estimatedFeeInBaseUnits = useEstimatedFeeInBaseUnits(
    signableTarget?.account,
    reviewed,
    answeredQuote,
  );
  const [attemptBlockReason, setAttemptBlockReason] = useState<SwapBlockReason>();

  const [signDrawer, setSignDrawer] = useState<SignDrawer | null>(null);
  const isSubmittedRef = useRef(false);
  const isSigningRef = useRef(false);

  const onTitleChange = useCallback(
    (title: string) => navigation.setOptions({ title }),
    [navigation],
  );
  const onOpenUrl = useCallback((url: string) => {
    void Linking.openURL(url);
  }, []);

  const startSigning = useCallback(() => {
    if (!signableTarget) return;
    isSubmittedRef.current = false;
    isSigningRef.current = true;
    setAttemptBlockReason(undefined);
    setSignDrawer({ target: signableTarget, swap, isOpen: true });
  }, [signableTarget, swap]);

  const approval = useAgentIntentSwapApproval({
    intentId,
    swap: reviewableSwap,
    account: signableTarget?.account,
    liveQuote,
    onReviewSwap: startSigning,
    onSent: refresh,
  });
  const { approvalOffered, unofferedApproval, isAwaitingConfirmation, openSheet } = approval;
  useEffect(() => setIsAwaitingApproval(isAwaitingConfirmation), [isAwaitingConfirmation]);

  const onReview = useCallback(() => {
    if (!signableTarget) return;
    if (tracking) trackReviewClicked(tracking);
    if (approvalOffered) openSheet();
    else startSigning();
  }, [approvalOffered, openSheet, signableTarget, startSigning, tracking]);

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

  const onSignJobStateChanged = useCallback(
    (jobState: AgentIntentSignIntentJobState) => {
      if (jobState.type === "crafting") isSigningRef.current = true;
      if (jobState.type !== "refused") return;
      isSigningRef.current = false;
      if (tracking) trackSignDeviceFailed(tracking.properties.intent, "device refused");
    },
    [tracking],
  );

  const onSignFinish = useCallback(
    (result: AgentIntentSignIntentResult) => {
      isSigningRef.current = false;
      if (tracking) trackSignResult(tracking.properties.intent, result);
      if (result.type === "failed" && result.error instanceof SwapBlockedError) {
        const { reason, fromQuoteRequest } = result.error;
        if (!fromQuoteRequest) setAttemptBlockReason(reason);
        if (fromQuoteRequest || isDecidedByLiveQuote(reason)) refresh();
      }
      if (result.type !== "submitted") return;
      isSubmittedRef.current = true;
    },
    [tracking, refresh],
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
    request: {
      intentId,
      onTitleChange,
      onReview,
      onReject,
      onOpenUrl,
      trackUsdRates,
      estimatedFeeInBaseUnits,
      liveSwapQuote: liveQuote && {
        status: liveQuote.status,
        toAmount: answeredQuote?.toAmount,
        blockReason: liveQuote.status === "pending" ? undefined : liveQuote.blockReason,
        attemptBlockReason,
        approvalOffered,
        unofferedApproval,
        isRetrying: isFetching,
        onRetry: refresh,
      },
    },
    tracking,
    signDrawer,
    approvalSheet: approval.sheet,
    onSignOpened,
    onSignJobStateChanged,
    onSignFinish,
    onSignInitializationFailed,
    onSignCancel,
    onSignDismissed,
  };
}
