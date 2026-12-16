import { useCallback, useEffect, useRef, useState } from "react";
import { Linking } from "react-native";
import type { AgentIntentId, AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import type { AllowanceResetStep, UnofferedApproval } from "@features/flow-agent-intent-review";
import { decimalAssetAmount, type AssetAmount } from "@features/platform-agent-intent";
import {
  allowanceResetCall,
  allowanceResetStepState,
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
  type SwapPreparationPorts,
  type SwapQuote,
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
import { urls } from "~/utils/urls";
import { swapApprovalSignIntentLWMDefinition } from "../../deviceIntents/swapApprovalSign/intentLWMDefinition";
import { recordSentSwapApproval, useSentSwapApproval } from "../../hooks/sentSwapApprovals";
import { useAgentIntentSwapPorts } from "../../hooks/useAgentIntentSwapPorts";
import { useSoldToken, type SoldToken } from "../../hooks/useSoldToken";
import { getAgentIntentSigning } from "../../utils/agentIntentSigning";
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
      onLearnMore: () => void;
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

type AllowanceIdentity = Pick<SwapQuote, "allowanceToken" | "allowanceSpender">;

type RetainedQuote = Readonly<{
  swapKey: string;
  quote: SwapQuote;
  allowance: AllowanceIdentity | undefined;
}>;

type OfferableQuotes = Readonly<{
  approvable?: ApprovableQuote;
  resettable?: ResettableQuote;
}>;

type StageInputs = Readonly<{
  phase: Phase;
  failure: Error | undefined;
  sold: AssetAmount | undefined;
  approvalStatus: SwapApprovalStatus | undefined;
  resetStatus: SwapApprovalStatus | undefined;
  approvalConfirmed: boolean;
  offerable: OfferableQuotes;
  tokenName: string | undefined;
  onReviewSwap: () => void;
  onApprove: (quote: ApprovableQuote) => void;
  onReset: (quote: ResettableQuote) => void;
}>;

type Params = Readonly<{
  intentId: AgentIntentId;
  swap: AgentIntentSwapOperation | undefined;
  account: Account | undefined;
  liveQuote: LiveSwapQuote | undefined;
  onReviewSwap: () => void;
  onSent: () => void;
}>;

type SigningParams = Readonly<{
  intentId: AgentIntentId;
  swap: AgentIntentSwapOperation | undefined;
  account: Account | undefined;
  onSent: () => void;
}>;

const BROADCAST_CONFIG = {
  mevProtected: false,
  source: { type: "coin-module", name: "ledger-live-mobile" },
} as const;

function toError(rejection: unknown): Error {
  return rejection instanceof Error ? rejection : new Error(String(rejection));
}

function openTokenApprovalsArticle() {
  void Linking.openURL(urls.tokenApprovals);
}

async function approvalTransaction(account: Account, call: SwapApprovalCall): Promise<Transaction> {
  const { family } = account.currency;
  const contractCallTransaction = getAgentIntentSigning(family)?.contractCallTransaction;
  if (!contractCallTransaction) throw new Error(`Token approvals are not supported on ${family}`);
  const bridge = await getAccountBridge(account);
  const transaction = await contractCallTransaction(account, call);
  const prepared = await bridge.prepareTransaction(account, transaction);
  const status = await bridge.getTransactionStatus(account, prepared);
  const [invalidity] = Object.values(status.errors);
  if (invalidity) throw invalidity;
  return prepared;
}

async function approvalCallOf(
  request: ApprovalRequest,
  swap: AgentIntentSwapOperation,
  ports: SwapPreparationPorts,
): Promise<Readonly<{ units: bigint; call: SwapApprovalCall }>> {
  if (request.kind === "reset") return { units: 0n, call: allowanceResetCall(request.quote) };
  const units = await swapAmountFromUnits(swap, ports, new AbortController().signal);
  return { units, call: swapApprovalCall(request.quote, units) };
}

function statusOf(sent: SentSwapApproval | undefined, now: number): SwapApprovalStatus | undefined {
  if (!sent) return undefined;
  return {
    hash: unconfirmedApprovalHash(sent),
    awaitingConfirmation: awaitsApprovalConfirmation(sent, now),
  };
}

function answeredQuoteOf(liveQuote: LiveSwapQuote | undefined): SwapQuote | undefined {
  return liveQuote?.status === "answered" ? liveQuote.quote : undefined;
}

function swapKeyOf(intentId: AgentIntentId, swap: AgentIntentSwapOperation): string {
  const { sender, network, provider, fromAsset, toAsset, fromAmount } = swap;
  return [intentId, sender, network, provider, fromAsset, toAsset, fromAmount].join(":");
}

function allowanceIdentityOf(quote: SwapQuote | undefined): AllowanceIdentity | undefined {
  if (!quote) return undefined;
  const { allowanceToken, allowanceSpender } = quote;
  if (allowanceToken === undefined && allowanceSpender === undefined) return undefined;
  return { allowanceToken, allowanceSpender };
}

function retainedFor(
  retained: RetainedQuote | undefined,
  swapKey: string | undefined,
): RetainedQuote | undefined {
  return swapKey !== undefined && retained?.swapKey === swapKey ? retained : undefined;
}

function useLastAnsweredQuote(
  intentId: AgentIntentId,
  swap: AgentIntentSwapOperation | undefined,
  answered: SwapQuote | undefined,
) {
  const swapKey = swap && swapKeyOf(intentId, swap);
  const [retained, setRetained] = useState<RetainedQuote>();

  useEffect(() => {
    if (!swapKey || !answered) return;
    setRetained(current => ({
      swapKey,
      quote: answered,
      allowance: allowanceIdentityOf(answered) ?? retainedFor(current, swapKey)?.allowance,
    }));
  }, [swapKey, answered]);

  const earlier = retainedFor(retained, swapKey);
  return {
    quote: answered ?? earlier?.quote,
    allowance: allowanceIdentityOf(answered) ?? earlier?.allowance,
  };
}

function sentApprovalKeysOf(
  swap: AgentIntentSwapOperation | undefined,
  allowance: AllowanceIdentity | undefined,
) {
  if (!swap || !allowance) return { approval: undefined, reset: undefined };
  return {
    approval: sentSwapApprovalKey(swap.sender, allowance, "approval"),
    reset: sentSwapApprovalKey(swap.sender, allowance, "reset"),
  };
}

function offerableQuotesOf(
  quote: SwapQuote | undefined,
  network: string,
  soldContract: string | undefined,
): OfferableQuotes {
  if (!quote) return {};
  return {
    approvable: canApproveQuote(quote, network, soldContract) ? quote : undefined,
    resettable: canResetAllowance(quote, network, soldContract) ? quote : undefined,
  };
}

function isApprovalOffered(
  liveQuote: LiveSwapQuote | undefined,
  { approvable, resettable }: OfferableQuotes,
  resetStatus: SwapApprovalStatus | undefined,
): boolean {
  if (liveQuote?.status !== "answered") return false;
  if (liveQuote.blockReason === "approval_required") {
    return (approvable ?? resettable) !== undefined;
  }
  return liveQuote.blockReason === undefined && resetStatus?.awaitingConfirmation === true;
}

function unofferedApprovalOf(
  quote: SwapQuote | undefined,
  swap: AgentIntentSwapOperation | undefined,
  soldToken: SoldToken,
): UnofferedApproval | undefined {
  if (!quote || !swap) return undefined;
  const reason = unofferedApprovalReason(quote, swap.network, soldToken.lookup);
  if (!reason) return undefined;
  if (reason !== "sold_token_unavailable") return { reason };
  return { reason, retry: { isRetrying: soldToken.isRetrying, onRetry: soldToken.retry } };
}

function tokenOf(contract: string, name: string | undefined): TokenIdentity {
  return name ? { contract, name } : { contract };
}

function unconfirmedHashOf(status: SwapApprovalStatus | undefined) {
  return status?.hash ? { unconfirmedHash: status.hash } : {};
}

function sentStageOf(inputs: StageInputs, ticker: string): SwapApprovalStage | undefined {
  if (inputs.resetStatus?.awaitingConfirmation) return { step: "waiting", ticker, resetting: true };
  if (inputs.approvalConfirmed) {
    return { step: "confirmed", ticker, onReviewSwap: inputs.onReviewSwap };
  }
  if (inputs.approvalStatus?.awaitingConfirmation) {
    return { step: "waiting", ticker, resetting: false };
  }
  return undefined;
}

function offerStageOf(inputs: StageInputs, sold: AssetAmount): SwapApprovalStage | undefined {
  const { approvable, resettable } = inputs.offerable;
  if (resettable) {
    return {
      step: "reset",
      provider: swapProviderDisplayName(resettable.provider),
      ticker: sold.ticker,
      token: tokenOf(resettable.allowanceToken, inputs.tokenName),
      ...unconfirmedHashOf(inputs.resetStatus),
      onReset: () => inputs.onReset(resettable),
    };
  }
  if (!approvable) return undefined;
  return {
    step: "offer",
    provider: swapProviderDisplayName(approvable.provider),
    amount: sold.amount,
    ticker: sold.ticker,
    token: tokenOf(approvable.allowanceToken, inputs.tokenName),
    ...unconfirmedHashOf(inputs.approvalStatus),
    onApprove: () => inputs.onApprove(approvable),
    onLearnMore: openTokenApprovalsArticle,
  };
}

function approvalStageOf(inputs: StageInputs): SwapApprovalStage | undefined {
  const { phase, failure, sold } = inputs;
  if (phase === "preparing" || phase === "sending") return { step: "sending" };
  if (phase === "failed" && failure) return { step: "failed", error: failure };
  if (!sold) return undefined;
  return sentStageOf(inputs, sold.ticker) ?? offerStageOf(inputs, sold);
}

function allowanceResetStepOf(
  sold: AssetAmount | undefined,
  sentReset: SentSwapApproval | undefined,
  context: Readonly<{ intentId: AgentIntentId; now: number; resettable: boolean }>,
): AllowanceResetStep | undefined {
  if (!sold) return undefined;
  const state = allowanceResetStepState(sentReset, context);
  return state && { ticker: sold.ticker, state };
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

function useSwapApprovalSigning({ intentId, swap, account, onSent }: SigningParams) {
  const dispatch = useDispatch();
  const ports = useAgentIntentSwapPorts(account);
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [failure, setFailure] = useState<Error>();
  const [prepared, setPrepared] = useState<PreparedApproval>();
  const [signing, setSigning] = useState<SwapApprovalSigning>();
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

  const leaveSigning = useCallback(() => {
    setSigning(undefined);
    goTo("idle");
  }, [goTo]);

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
        const { units, call } = await approvalCallOf(request, swap, ports);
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
    if (!signedOperation || !prepared || !swap || !account) {
      leaveSigning();
      return;
    }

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
  }, [account, broadcast, dispatch, fail, goTo, intentId, leaveSigning, onSent, prepared, swap]);

  const onUserCancel = useCallback(() => {
    if (phaseRef.current !== "signing") return;
    leaveSigning();
  }, [leaveSigning]);

  const isSigning = useCallback(() => phaseRef.current === "signing", []);

  const dismissFailure = useCallback(() => {
    if (phaseRef.current !== "failed") return;
    setFailure(undefined);
    goTo("idle");
  }, [goTo]);

  return {
    phase,
    failure,
    signing,
    send,
    onIntentJobComplete,
    onUserCancel,
    isSigning,
    dismissFailure,
  };
}

export function useAgentIntentSwapApproval({
  intentId,
  swap,
  account,
  liveQuote,
  onReviewSwap,
  onSent,
}: Params) {
  const soldToken = useSoldToken(swap?.fromAsset);
  const quote = answeredQuoteOf(liveQuote);
  const lastQuote = useLastAnsweredQuote(intentId, swap, quote);
  const keys = sentApprovalKeysOf(swap, lastQuote.allowance);
  const sentApproval = useSentSwapApproval(keys.approval);
  const sentReset = useSentSwapApproval(keys.reset);
  const now = useNow(sentApproval, sentReset);
  useSentApprovalConfirmation(keys.approval, sentApproval, liveQuote, swap?.fromAmount, "approval");
  useSentApprovalConfirmation(keys.reset, sentReset, liveQuote, swap?.fromAmount, "reset");

  const approvalSigning = useSwapApprovalSigning({ intentId, swap, account, onSent });
  const { send, isSigning, dismissFailure } = approvalSigning;
  const [isSheetRequested, setIsSheetRequested] = useState(false);

  const soldContract =
    soldToken.lookup.status === "resolved" ? soldToken.lookup.contract : undefined;
  const offerable = offerableQuotesOf(
    account ? quote : undefined,
    swap?.network ?? "",
    soldContract,
  );
  const approvalStatus = statusOf(sentApproval, now);
  const resetStatus = statusOf(sentReset, now);
  const isSentAwaitingConfirmation =
    approvalStatus?.awaitingConfirmation === true || resetStatus?.awaitingConfirmation === true;
  const stillNeedsApproval = lastQuote.quote?.approvalRequired === true;
  const sold = swap && decimalAssetAmount(swap.fromAsset, swap.fromAmount);

  const stage = approvalStageOf({
    phase: approvalSigning.phase,
    failure: approvalSigning.failure,
    sold,
    approvalStatus,
    resetStatus,
    approvalConfirmed: approvalStatus !== undefined && lastQuote.quote?.approvalRequired === false,
    offerable,
    tokenName: soldToken.name,
    onReviewSwap: () => {
      setIsSheetRequested(false);
      onReviewSwap();
    },
    onApprove: approvable => void send({ kind: "approval", quote: approvable }),
    onReset: resettable => void send({ kind: "reset", quote: resettable }),
  });

  const openSheet = useCallback(() => setIsSheetRequested(true), []);
  const onClose = useCallback(() => {
    if (isSigning()) return;
    setIsSheetRequested(false);
    dismissFailure();
  }, [dismissFailure, isSigning]);

  const sheet: SwapApprovalSheet = {
    isOpen: isSheetRequested && stage !== undefined && approvalSigning.phase !== "signing",
    stage,
    signing: approvalSigning.signing,
    onClose,
    onIntentJobComplete: approvalSigning.onIntentJobComplete,
    onUserCancel: approvalSigning.onUserCancel,
  };

  return {
    approvalOffered: isApprovalOffered(liveQuote, offerable, resetStatus),
    unofferedApproval: unofferedApprovalOf(quote, swap, soldToken),
    allowanceReset: allowanceResetStepOf(sold, sentReset, {
      intentId,
      now,
      resettable: offerable.resettable !== undefined,
    }),
    isAwaitingConfirmation: stillNeedsApproval && isSentAwaitingConfirmation,
    sheet,
    openSheet,
  };
}
