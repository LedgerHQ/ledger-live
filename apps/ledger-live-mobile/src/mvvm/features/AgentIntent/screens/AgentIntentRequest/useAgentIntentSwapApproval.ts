import { useCallback, useEffect, useRef, useState } from "react";
import BigNumber from "bignumber.js";
import type { AgentIntentId, AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import type { UnofferedApproval } from "@features/flow-agent-intent-review";
import { decimalAssetAmount } from "@features/platform-agent-intent";
import {
  allowanceResetCall,
  APPROVAL_CONFIRMATION_TIMEOUT_MS,
  awaitsApprovalConfirmation,
  canApproveQuote,
  canResetAllowance,
  confirmsSentApproval,
  sentSwapApprovalKey,
  swapAmountFromUnits,
  swapApprovalCall,
  swapProviderDisplayName,
  unconfirmedApprovalHash,
  unofferedApprovalReason,
  type ApprovableQuote,
  type ResettableQuote,
  type SentSwapApproval,
  type SwapApprovalCall,
  type SwapApprovalKind,
} from "@features/platform-agent-intent/swap";
import { createIntent, type Intent } from "@features/platform-device-intent";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import { toBroadcastError } from "@ledgerhq/live-common/flows/send/presentBroadcastError";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import { useBroadcast } from "@ledgerhq/live-common/hooks/useBroadcast";
import type {
  SignTransactionIntentInput,
  SignTransactionIntentWithResultJobState,
} from "@ledgerhq/live-common/intents/signTransactionIntent";
import type { Account, SignedOperation } from "@ledgerhq/types-live";
import {
  buildDeviceInitializationInput,
  type InitializationInput,
} from "LLM/components/DeviceIntentExecutor";
import type { SignatureExtraProps } from "LLM/features/Send/screens/Signature/intents/signTransactionIntent/types";
import { updateAccountWithUpdater } from "~/actions/accounts";
import { useDispatch } from "~/context/hooks";
import { broadcastLogger } from "~/datadog";
import { swapApprovalSignIntentLWMDefinition } from "../../deviceIntents/swapApprovalSign/intentLWMDefinition";
import { recordSentSwapApproval, useSentSwapApproval } from "../../hooks/sentSwapApprovals";
import { useAgentIntentSwapPorts } from "../../hooks/useAgentIntentSwapPorts";
import { useSoldToken } from "../../hooks/useSoldToken";
import type { LiveSwapQuote } from "./useAgentIntentLiveSwapQuote";

type TokenIdentity = Readonly<{ contract: string; name?: string }>;

export type SwapApprovalStage =
  | Readonly<{
      step: "offer";
      provider: string;
      amount: string;
      ticker: string;
      token: TokenIdentity;
      unconfirmedHash?: string;
      onApprove: () => void;
    }>
  | Readonly<{
      step: "reset";
      provider: string;
      ticker: string;
      token: TokenIdentity;
      unconfirmedHash?: string;
      onReset: () => void;
    }>
  | Readonly<{ step: "waiting"; ticker: string; resetting: boolean }>
  | Readonly<{ step: "confirmed"; ticker: string; onReviewSwap: () => void }>
  | Readonly<{ step: "sending" }>
  | Readonly<{ step: "failed"; error: Error }>;

export type SwapApprovalSigning = Readonly<{
  intent: Intent<
    SignTransactionIntentWithResultJobState,
    SignTransactionIntentInput,
    SignatureExtraProps,
    SignedOperation
  >;
  deviceInitializationInput: InitializationInput;
}>;

export type SwapApprovalSheet = Readonly<{
  isOpen: boolean;
  stage: SwapApprovalStage | undefined;
  signing: SwapApprovalSigning | undefined;
  onClose: () => void;
  onIntentJobComplete: () => void;
  onUserCancel: () => void;
}>;

type SwapApprovalStatus = Readonly<{ hash?: string; awaitingConfirmation: boolean }>;

type ApprovalRequest =
  | Readonly<{ kind: "approval"; quote: ApprovableQuote }>
  | Readonly<{ kind: "reset"; quote: ResettableQuote }>;

type PreparedApproval = Readonly<{ key: string; transaction: Transaction; units: bigint }>;

type Phase = "idle" | "preparing" | "signing" | "sending" | "failed";

type Params = Readonly<{
  intentId: AgentIntentId;
  swap: AgentIntentSwapOperation | undefined;
  account: Account | undefined;
  liveQuote: LiveSwapQuote | undefined;
  onReviewSwap: () => void;
  onSent: () => void;
}>;

const BROADCAST_CONFIG = {
  mevProtected: false,
  source: { type: "coin-module", name: "ledger-live-mobile" },
} as const;

function toError(rejection: unknown): Error {
  return rejection instanceof Error ? rejection : new Error(String(rejection));
}

async function approvalTransaction(account: Account, call: SwapApprovalCall): Promise<Transaction> {
  const bridge = await getAccountBridge(account);
  const transaction = bridge.updateTransaction(bridge.createTransaction(account), {
    recipient: call.to,
    amount: new BigNumber(0),
    data: Buffer.from(call.data.slice(2), "hex"),
  });
  return bridge.prepareTransaction(account, transaction);
}

function statusOf(sent: SentSwapApproval | undefined, now: number): SwapApprovalStatus | undefined {
  if (!sent) return undefined;
  return {
    hash: unconfirmedApprovalHash(sent),
    awaitingConfirmation: awaitsApprovalConfirmation(sent, now),
  };
}

function useNow(...sent: ReadonlyArray<SentSwapApproval | undefined>): number {
  const [now, setNow] = useState(() => Date.now());
  const latestSentAt = Math.max(...sent.map(approval => approval?.sentAt ?? 0));

  useEffect(() => {
    if (latestSentAt === 0) return;
    const remaining = latestSentAt + APPROVAL_CONFIRMATION_TIMEOUT_MS - Date.now();
    const timer = setTimeout(() => setNow(Date.now()), Math.max(remaining, 0));
    return () => clearTimeout(timer);
  }, [latestSentAt]);

  return now;
}

function useSentApprovalConfirmation(
  key: string | undefined,
  sent: SentSwapApproval | undefined,
  liveQuote: LiveSwapQuote | undefined,
  fromAmount: string | undefined,
  kind: SwapApprovalKind,
) {
  const answered = liveQuote?.status === "answered" ? liveQuote : undefined;
  const isConfirmed =
    fromAmount !== undefined &&
    answered !== undefined &&
    confirmsSentApproval(sent, answered.quote, answered.answeredAt, fromAmount, kind);

  useEffect(() => {
    if (!isConfirmed || !key || !sent) return;
    recordSentSwapApproval(key, { ...sent, confirmed: true });
  }, [isConfirmed, key, sent]);
}

export function useAgentIntentSwapApproval({
  intentId,
  swap,
  account,
  liveQuote,
  onReviewSwap,
  onSent,
}: Params) {
  const dispatch = useDispatch();
  const ports = useAgentIntentSwapPorts(account);
  const soldToken = useSoldToken(swap?.fromAsset);
  const quote = liveQuote?.status === "answered" ? liveQuote.quote : undefined;
  const approvalKey =
    swap && quote ? sentSwapApprovalKey(swap.sender, quote, "approval") : undefined;
  const resetKey = swap && quote ? sentSwapApprovalKey(swap.sender, quote, "reset") : undefined;
  const sentApproval = useSentSwapApproval(approvalKey);
  const sentReset = useSentSwapApproval(resetKey);
  const now = useNow(sentApproval, sentReset);
  useSentApprovalConfirmation(approvalKey, sentApproval, liveQuote, swap?.fromAmount, "approval");
  useSentApprovalConfirmation(resetKey, sentReset, liveQuote, swap?.fromAmount, "reset");

  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [failure, setFailure] = useState<Error>();
  const [prepared, setPrepared] = useState<PreparedApproval>();
  const [signing, setSigning] = useState<SwapApprovalSigning>();
  const [isSheetRequested, setIsSheetRequested] = useState(false);
  const signedOperationRef = useRef<SignedOperation | undefined>(undefined);

  const goTo = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const fail = useCallback(
    (error: Error) => {
      setSigning(undefined);
      setFailure(error);
      goTo("failed");
    },
    [goTo],
  );

  const broadcast = useBroadcast({
    account,
    transaction: prepared?.transaction,
    broadcastConfig: BROADCAST_CONFIG,
    logger: broadcastLogger,
  });

  const send = useCallback(
    async (request: ApprovalRequest) => {
      if (!swap || !account || !ports || phaseRef.current !== "idle") return;
      goTo("preparing");
      try {
        const units =
          request.kind === "reset"
            ? 0n
            : await swapAmountFromUnits(swap, ports, new AbortController().signal);
        const call =
          request.kind === "reset"
            ? allowanceResetCall(request.quote)
            : swapApprovalCall(request.quote, units);
        const transaction = await approvalTransaction(account, call);
        const deviceInitializationInput = await buildDeviceInitializationInput({
          appRequest: { account },
          flow: FlowName.swap,
        });
        const input: SignTransactionIntentInput = { account, transaction, parentAccount: null };
        const intent = createIntent(swapApprovalSignIntentLWMDefinition, input, {
          onResult: signedOperation => {
            signedOperationRef.current = signedOperation;
          },
        });
        setPrepared({
          key: sentSwapApprovalKey(swap.sender, request.quote, request.kind),
          transaction,
          units,
        });
        setSigning({ intent, deviceInitializationInput });
        goTo("signing");
      } catch (error) {
        fail(toError(error));
      }
    },
    [account, fail, goTo, ports, swap],
  );

  const onIntentJobComplete = useCallback(() => {
    const signedOperation = signedOperationRef.current;
    signedOperationRef.current = undefined;
    if (!signedOperation || !prepared || !swap || !account) return;

    goTo("sending");
    setSigning(undefined);
    broadcast(signedOperation).then(
      operation => {
        recordSentSwapApproval(prepared.key, {
          intentId,
          hash: operation.hash,
          sentAt: Date.now(),
          amount: swap.fromAmount,
          units: prepared.units,
        });
        dispatch(
          updateAccountWithUpdater({
            accountId: account.id,
            updater: current => addPendingOperation(current, operation),
          }),
        );
        goTo("idle");
        onSent();
      },
      error => fail(toBroadcastError(error)),
    );
  }, [account, broadcast, dispatch, fail, goTo, intentId, onSent, prepared, swap]);

  const onUserCancel = useCallback(() => {
    if (phaseRef.current !== "signing") return;
    setSigning(undefined);
    goTo("idle");
  }, [goTo]);

  const network = swap?.network ?? "";
  const soldContract =
    soldToken.lookup.status === "resolved" ? soldToken.lookup.contract : undefined;
  const approvable =
    quote && account && canApproveQuote(quote, network, soldContract) ? quote : undefined;
  const resettable =
    quote && account && canResetAllowance(quote, network, soldContract) ? quote : undefined;
  const approvalStatus = statusOf(sentApproval, now);
  const resetStatus = statusOf(sentReset, now);
  const blockReason = liveQuote?.status === "answered" ? liveQuote.blockReason : undefined;
  const approvalOffered =
    liveQuote?.status === "answered" &&
    ((blockReason === "approval_required" && (approvable ?? resettable) !== undefined) ||
      (blockReason === undefined && resetStatus?.awaitingConfirmation === true));
  const unofferedReason =
    quote && swap ? unofferedApprovalReason(quote, network, soldToken.lookup) : undefined;
  const unofferedApproval: UnofferedApproval | undefined = unofferedReason && {
    reason: unofferedReason,
    ...(unofferedReason === "sold_token_unavailable"
      ? { retry: { isRetrying: soldToken.isRetrying, onRetry: soldToken.retry } }
      : {}),
  };
  const isAwaitingConfirmation =
    quote?.approvalRequired === true &&
    (approvalStatus?.awaitingConfirmation === true || resetStatus?.awaitingConfirmation === true);
  const approvalConfirmed = approvalStatus !== undefined && quote?.approvalRequired === false;

  const sold = swap && decimalAssetAmount(swap.fromAsset, swap.fromAmount);
  const ticker = sold?.ticker ?? "";
  const tokenOf = (contract: string): TokenIdentity => ({
    contract,
    ...(soldToken.name ? { name: soldToken.name } : {}),
  });

  const reviewSwap = () => {
    setIsSheetRequested(false);
    onReviewSwap();
  };

  const stage = ((): SwapApprovalStage | undefined => {
    if (phase === "preparing" || phase === "sending") return { step: "sending" };
    if (phase === "failed" && failure) return { step: "failed", error: failure };
    if (!sold) return undefined;
    if (resetStatus?.awaitingConfirmation) return { step: "waiting", ticker, resetting: true };
    if (approvalConfirmed) return { step: "confirmed", ticker, onReviewSwap: reviewSwap };
    if (approvalStatus?.awaitingConfirmation) return { step: "waiting", ticker, resetting: false };
    if (resettable) {
      return {
        step: "reset",
        provider: swapProviderDisplayName(resettable.provider),
        ticker,
        token: tokenOf(resettable.allowanceToken),
        ...(resetStatus?.hash ? { unconfirmedHash: resetStatus.hash } : {}),
        onReset: () => void send({ kind: "reset", quote: resettable }),
      };
    }
    if (!approvable) return undefined;
    return {
      step: "offer",
      provider: swapProviderDisplayName(approvable.provider),
      amount: sold.amount,
      ticker,
      token: tokenOf(approvable.allowanceToken),
      ...(approvalStatus?.hash ? { unconfirmedHash: approvalStatus.hash } : {}),
      onApprove: () => void send({ kind: "approval", quote: approvable }),
    };
  })();

  const openSheet = useCallback(() => setIsSheetRequested(true), []);
  const onClose = useCallback(() => {
    setIsSheetRequested(false);
    if (phaseRef.current !== "failed") return;
    setFailure(undefined);
    goTo("idle");
  }, [goTo]);

  const sheet: SwapApprovalSheet = {
    isOpen: isSheetRequested && stage !== undefined && phase !== "signing",
    stage,
    signing,
    onClose,
    onIntentJobComplete,
    onUserCancel,
  };

  return { approvalOffered, unofferedApproval, isAwaitingConfirmation, sheet, openSheet };
}
