import { useEffect } from "react";
import { useSelector } from "react-redux";
import {
  AGENT_INTENT_REFRESH_INTERVAL_MS,
  agentIntentReviewerApi,
  useGetAgentIntentQuery,
} from "@domain/api-agent-intent";
import type { AccountUUID } from "@domain/entity-account";
import { selectAccountBalances, type WithAccountBalances } from "@domain/entity-account-balance";
import {
  isPendingAgentIntentStatus,
  type AgentIntentId,
  type AgentIntentRecord,
  type AgentIntentRecordStatus,
} from "@domain/entity-agent-intent";
import { useAccountData } from "@features/platform-account-data";
import { useTranslation } from "@shared/i18n";
import {
  decimalAssetAmount,
  displayAmount,
  formatIntentAddress,
  normalizeAssetId,
  summarizeIntent,
  useBaseUnitsAmountOf,
  useUsdValueOf,
  type AssetAmount,
} from "@features/platform-agent-intent";
import {
  compareSwapAmounts,
  hasInsufficientSwapBalance,
  isDecidedByLiveQuote,
  isRetryableQuoteFailure,
  swapQuoteChangePercent,
  type SwapBlockReason,
} from "@features/platform-agent-intent/swap";
import { swapProviderDisplay } from "./providers";
import { transactionExplorerUrl } from "./transactionExplorer";
import {
  selectWalletAccountName,
  selectWalletAccountUUID,
  type WalletAccountState,
} from "./walletAccountName";
import type {
  AllowanceResetStep,
  DisplayedValue,
  IntentRequestProps,
  IntentRequestViewProps,
  LiveSwapQuoteProps,
  RequestActions,
  RequestData,
  SwapBlock,
  SwapQuoteUpdate,
} from "./IntentRequest.types";

type WalletAccountNames = Readonly<{ sender?: string; recipient?: string }>;
type SenderBalances = ReadonlyArray<Readonly<{ assetId: string; balance: string }>> | undefined;
type ReviewedSwap = Readonly<{ fromAsset: string; fromAmount: string; toAmount: string }>;
type RequestCallbacks = Pick<IntentRequestProps, "onReview" | "onReject" | "onOpenUrl">;
type UsdValueOf = (asset: AssetAmount) => string | undefined;
type ValueOf = (
  ledgerId: string,
  baseUnits: string | undefined,
  maxFractionDigits?: number,
) => DisplayedValue | undefined;
type PendingValues = Readonly<{
  balanceOf: (ledgerId: string) => DisplayedValue | undefined;
  estimatedFee: DisplayedValue | undefined;
}>;
type ReviewButton = Readonly<{ isReviewDisabled: boolean; isReviewLoading: boolean }>;
type SwapReview = ReviewButton &
  Readonly<{
    refreshedToAmount?: string;
    quoteUpdate?: SwapQuoteUpdate;
    block?: SwapBlock;
    allowanceReset?: AllowanceResetStep;
  }>;

const BALANCE_FRACTION_DIGITS = 8;
const NO_ASSETS: readonly AssetAmount[] = [];
const NO_LEDGER_IDS: readonly string[] = [];
const NO_PENDING_VALUES: PendingValues = { balanceOf: () => undefined, estimatedFee: undefined };
const AWAITING_CHAIN_STATUSES = new Set<AgentIntentRecordStatus>(["signed", "broadcast"]);

function canStillProgress(status: AgentIntentRecordStatus): boolean {
  return isPendingAgentIntentStatus(status) || AWAITING_CHAIN_STATUSES.has(status);
}

function useRefreshWhileInProgress(intentId: AgentIntentId) {
  const { data } = agentIntentReviewerApi.endpoints.getAgentIntent.useQueryState(intentId);
  const isInProgress = data !== undefined && canStillProgress(data.status);
  return { pollingInterval: isInProgress ? AGENT_INTENT_REFRESH_INTERVAL_MS : 0 };
}

const NO_SWAP_REVIEW: SwapReview = { isReviewDisabled: false, isReviewLoading: false };
const SENDER_NOT_IN_WALLET_REVIEW: ReviewButton = {
  isReviewDisabled: true,
  isReviewLoading: false,
};

function swapQuoteUpdate(proposed: string, refreshed: string | undefined) {
  if (refreshed === undefined || compareSwapAmounts(proposed, refreshed) === 0) return undefined;
  return { proposed, refreshed, changePercent: swapQuoteChangePercent(proposed, refreshed) };
}

function swapPageBlock(
  live: LiveSwapQuoteProps | undefined,
  hasInsufficientBalance: boolean,
): SwapBlockReason | undefined {
  if (hasInsufficientBalance) return "insufficient_balance";
  if (live?.status !== "answered" || live.approvalOffered === true) return undefined;
  return live.blockReason;
}

function quoteRetry(
  live: LiveSwapQuoteProps | undefined,
  pageBlock: SwapBlockReason | undefined,
): SwapBlock["retry"] {
  if (live?.status !== "failed" || pageBlock !== undefined) return undefined;
  if (!isRetryableQuoteFailure(live.blockReason)) return undefined;
  return { isRetrying: live.isRetrying, onRetry: live.onRetry };
}

function swapBlock(
  live: LiveSwapQuoteProps | undefined,
  pageBlock: SwapBlockReason | undefined,
): SwapBlock | undefined {
  const quoteFailure = live?.status === "failed" ? live.blockReason : undefined;
  const attemptBlock = isDecidedByLiveQuote(live?.attemptBlockReason)
    ? undefined
    : live?.attemptBlockReason;
  const reason = pageBlock ?? quoteFailure ?? attemptBlock;
  if (!reason) return undefined;
  const unoffered = reason === "approval_required" ? live?.unofferedApproval : undefined;
  const retry = unoffered ? unoffered.retry : quoteRetry(live, pageBlock);
  return {
    reason,
    ...(retry ? { retry } : {}),
    ...(unoffered ? { unofferedApproval: unoffered.reason } : {}),
  };
}

function reviewSwap(
  live: LiveSwapQuoteProps | undefined,
  hasInsufficientBalance: boolean,
  proposedToAmount: string,
): SwapReview {
  if (!live && !hasInsufficientBalance) return NO_SWAP_REVIEW;
  const answered = live?.status === "answered" ? live : undefined;
  const pageBlock = swapPageBlock(live, hasInsufficientBalance);
  return {
    refreshedToAmount: answered?.toAmount,
    quoteUpdate: swapQuoteUpdate(proposedToAmount, answered?.toAmount),
    block: swapBlock(live, pageBlock),
    allowanceReset: live?.allowanceReset,
    isReviewDisabled: pageBlock !== undefined || (live !== undefined && !answered),
    isReviewLoading: live?.status === "pending" && pageBlock === undefined,
  };
}

function transferOf(record: AgentIntentRecord | undefined) {
  const intent = record?.intent;
  return intent?.type === "send" || intent?.type === "swap" ? intent : undefined;
}

function swapSourceIds(swap: ReviewedSwap | undefined): readonly string[] {
  return swap ? [normalizeAssetId(swap.fromAsset)] : NO_LEDGER_IDS;
}

function pricedLedgerIds(
  network: string | undefined,
  assets: readonly AssetAmount[],
): readonly string[] {
  return network ? [network, ...assets.map(asset => asset.ledgerId)] : NO_LEDGER_IDS;
}

function balanceIn(senderBalances: SenderBalances, ledgerId: string): string | undefined {
  return senderBalances?.find(row => row.assetId === ledgerId)?.balance;
}

function pendingValuesOf(
  valueOf: ValueOf,
  senderBalances: SenderBalances,
  network: string | undefined,
  estimatedFeeInBaseUnits: string | undefined,
): PendingValues {
  return {
    balanceOf: ledgerId =>
      valueOf(ledgerId, balanceIn(senderBalances, ledgerId), BALANCE_FRACTION_DIGITS),
    estimatedFee: network ? valueOf(network, estimatedFeeInBaseUnits) : undefined,
  };
}

function requestActionsOf(
  record: AgentIntentRecord,
  isPending: boolean,
  reviewButton: ReviewButton,
  { onReview, onReject, onOpenUrl }: RequestCallbacks,
): RequestActions {
  if (isPending) {
    return {
      kind: "pending",
      onReview,
      onReject,
      isReviewDisabled: reviewButton.isReviewDisabled,
      isReviewLoading: reviewButton.isReviewLoading,
    };
  }
  const explorerUrl = transactionExplorerUrl(record);
  return {
    kind: "resolved",
    status: record.status,
    onOpenExplorer: explorerUrl ? () => onOpenUrl(explorerUrl) : undefined,
  };
}

function useRequestTitle(
  intentType: string | undefined,
  onTitleChange: IntentRequestProps["onTitleChange"],
) {
  const { t } = useTranslation();
  useEffect(() => {
    if (intentType === "swap") onTitleChange(t("agentIntent.request.swapTitle"));
    else if (intentType === "send") onTitleChange(t("agentIntent.request.sendTitle"));
  }, [intentType, onTitleChange, t]);
}

function pricedAssets(record: AgentIntentRecord | undefined): readonly AssetAmount[] {
  if (!record) return NO_ASSETS;
  const summary = summarizeIntent(record);
  if (summary.kind === "send") return [summary.asset];
  if (summary.kind === "swap") return [summary.from, summary.to];
  return NO_ASSETS;
}

function useWalletAccountUUID(network: string | undefined, address: string | undefined) {
  return useSelector((state: WalletAccountState) =>
    network && address
      ? selectWalletAccountUUID(state, network, formatIntentAddress(address, network))
      : undefined,
  );
}

function useAccountBalances(accountUUID: AccountUUID | undefined) {
  useAccountData("balance", accountUUID);
  return useSelector((state: WithAccountBalances) =>
    accountUUID ? selectAccountBalances(state, accountUUID) : undefined,
  );
}

function useValueOf(ledgerIds: readonly string[], usdValueOf: UsdValueOf): ValueOf {
  const amountOf = useBaseUnitsAmountOf(ledgerIds);
  return (ledgerId, baseUnits, maxFractionDigits) => {
    const asset =
      baseUnits === undefined ? undefined : amountOf(ledgerId, baseUnits, maxFractionDigits);
    return asset ? { amount: displayAmount(asset), usdValue: usdValueOf(asset) } : undefined;
  };
}

function useWalletAccountName(network: string | undefined, address: string | undefined) {
  return useSelector((state: WalletAccountState) =>
    network && address
      ? selectWalletAccountName(state, network, formatIntentAddress(address, network))
      : undefined,
  );
}

function toRequest(
  record: AgentIntentRecord,
  accountNames: WalletAccountNames,
  usdValueOf: UsdValueOf,
  { balanceOf, estimatedFee }: PendingValues,
  swapReview: SwapReview,
): RequestData {
  const summary = summarizeIntent(record);
  const { intent } = record;
  if (summary.kind === "send" && intent.type === "send") {
    return {
      kind: "send",
      send: {
        ...summary.asset,
        account: accountNames.sender ?? formatIntentAddress(intent.sender, intent.network),
        usdValue: usdValueOf(summary.asset),
        balance: balanceOf(summary.asset.ledgerId),
      },
      recipient: formatIntentAddress(intent.recipient, intent.network),
      recipientAccount: accountNames.recipient,
      estimatedFee,
      memo: intent.memo,
      description: intent.description,
    };
  }
  if (summary.kind === "swap" && intent.type === "swap") {
    const account = accountNames.sender ?? formatIntentAddress(intent.sender, intent.network);
    const to = swapReview.refreshedToAmount
      ? decimalAssetAmount(intent.toAsset, swapReview.refreshedToAmount)
      : summary.to;
    return {
      kind: "swap",
      send: {
        ...summary.from,
        account,
        usdValue: usdValueOf(summary.from),
        balance: balanceOf(summary.from.ledgerId),
      },
      receive: {
        ...to,
        account,
        usdValue: usdValueOf(to),
        balance: balanceOf(to.ledgerId),
      },
      provider: swapProviderDisplay(intent.provider),
      estimatedFee,
      quoteUpdate: swapReview.quoteUpdate && {
        ...swapReview.quoteUpdate,
        proposed: displayAmount(summary.to),
        refreshed: displayAmount(to),
      },
      block: swapReview.block,
      allowanceReset: swapReview.allowanceReset,
      description: intent.description,
    };
  }
  return { kind: "unknown" };
}

export function useIntentRequestViewModel({
  intentId,
  onTitleChange,
  onReview,
  onReject,
  onOpenUrl,
  trackUsdRates,
  estimatedFeeInBaseUnits,
  liveSwapQuote,
}: IntentRequestProps): IntentRequestViewProps {
  const refresh = useRefreshWhileInProgress(intentId);
  const { data, isLoading, isFetching, refetch } = useGetAgentIntentQuery(intentId, refresh);
  const transfer = transferOf(data);
  const senderAccountName = useWalletAccountName(transfer?.network, transfer?.sender);
  const recipientAccountName = useWalletAccountName(
    transfer?.network,
    transfer?.type === "send" ? transfer.recipient : undefined,
  );
  const isPending = data !== undefined && isPendingAgentIntentStatus(data.status);
  const senderAccountUUID = useWalletAccountUUID(transfer?.network, transfer?.sender);
  const isSenderAccountMissing =
    isPending && transfer !== undefined && senderAccountUUID === undefined;
  const senderBalances = useAccountBalances(isPending ? senderAccountUUID : undefined);
  const swap = transfer?.type === "swap" ? transfer : undefined;
  const exactAmountOf = useBaseUnitsAmountOf(swapSourceIds(swap));
  const assets = pricedAssets(data);
  const ledgerIds = pricedLedgerIds(transfer?.network, assets);
  const usdValueOf = useUsdValueOf(ledgerIds, trackUsdRates);
  const valueOf = useValueOf(ledgerIds, usdValueOf);
  useRequestTitle(data?.intent.type, onTitleChange);

  if (isLoading || (isFetching && !data)) return { status: "loading" };
  if (!data) return { status: "error", onRetry: refetch };
  const pendingValues = isPending
    ? pendingValuesOf(valueOf, senderBalances, transfer?.network, estimatedFeeInBaseUnits)
    : NO_PENDING_VALUES;
  const swapReview =
    isPending && swap
      ? reviewSwapOf(swap, liveSwapQuote, senderBalances, exactAmountOf)
      : NO_SWAP_REVIEW;
  return {
    status: "ready",
    request: toRequest(
      data,
      { sender: senderAccountName, recipient: recipientAccountName },
      usdValueOf,
      pendingValues,
      swapReview,
    ),
    actions: requestActionsOf(
      data,
      isPending,
      isSenderAccountMissing ? SENDER_NOT_IN_WALLET_REVIEW : swapReview,
      { onReview, onReject, onOpenUrl },
    ),
    isSenderAccountMissing,
  };
}

function reviewSwapOf(
  swap: ReviewedSwap,
  liveSwapQuote: LiveSwapQuoteProps | undefined,
  senderBalances: SenderBalances,
  exactAmountOf: ReturnType<typeof useBaseUnitsAmountOf>,
): SwapReview {
  const fromAsset = normalizeAssetId(swap.fromAsset);
  const fromBalance = balanceIn(senderBalances, fromAsset);
  const fromBalanceAmount =
    fromBalance === undefined ? undefined : exactAmountOf(fromAsset, fromBalance)?.exactAmount;
  return reviewSwap(
    liveSwapQuote,
    hasInsufficientSwapBalance(fromAsset, swap.fromAmount, fromBalanceAmount),
    swap.toAmount,
  );
}
