import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useGetAgentIntentQuery } from "@domain/api-agent-intent";
import { isPendingAgentIntentStatus, type AgentIntentRecord } from "@domain/entity-agent-intent";
import { useTranslation } from "@shared/i18n";
import {
  formatIntentAddress,
  summarizeIntent,
  useUsdValueOf,
  type AssetAmount,
} from "@features/platform-agent-intent";
import { swapProviderDisplay } from "./providers";
import { transactionExplorerUrl } from "./transactionExplorer";
import { selectWalletAccountName, type WalletAccountState } from "./walletAccountName";
import type {
  IntentRequestProps,
  IntentRequestViewProps,
  RequestActions,
  RequestData,
} from "./IntentRequest.types";

type WalletAccountNames = Readonly<{ sender?: string; recipient?: string }>;
type UsdValueOf = (asset: AssetAmount) => string | undefined;

const NO_ASSETS: readonly AssetAmount[] = [];

function pricedAssets(record: AgentIntentRecord | undefined): readonly AssetAmount[] {
  if (!record) return NO_ASSETS;
  const summary = summarizeIntent(record);
  if (summary.kind === "send") return [summary.asset];
  if (summary.kind === "swap") return [summary.from, summary.to];
  return NO_ASSETS;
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
      },
      recipient: formatIntentAddress(intent.recipient, intent.network),
      recipientAccount: accountNames.recipient,
      memo: intent.memo,
      description: intent.description,
    };
  }
  if (summary.kind === "swap" && intent.type === "swap") {
    const account = accountNames.sender ?? formatIntentAddress(intent.sender, intent.network);
    return {
      kind: "swap",
      send: {
        ...summary.from,
        account,
        usdValue: usdValueOf(summary.from),
      },
      receive: {
        ...summary.to,
        account,
        usdValue: usdValueOf(summary.to),
      },
      provider: swapProviderDisplay(intent.provider),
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
}: IntentRequestProps): IntentRequestViewProps {
  const { t } = useTranslation();
  const { data, isLoading, isFetching, refetch } = useGetAgentIntentQuery(intentId);
  const intentType = data?.intent.type;
  const transfer =
    data?.intent.type === "send" || data?.intent.type === "swap" ? data.intent : undefined;
  const senderAccountName = useWalletAccountName(transfer?.network, transfer?.sender);
  const recipientAccountName = useWalletAccountName(
    transfer?.network,
    transfer?.type === "send" ? transfer.recipient : undefined,
  );
  const usdValueOf = useUsdValueOf(pricedAssets(data), trackUsdRates);

  useEffect(() => {
    if (intentType === "swap") onTitleChange(t("agentIntent.request.swapTitle"));
    else if (intentType === "send") onTitleChange(t("agentIntent.request.sendTitle"));
  }, [intentType, onTitleChange, t]);

  if (isLoading || (isFetching && !data)) return { status: "loading" };
  if (!data) return { status: "error", onRetry: refetch };
  const explorerUrl = transactionExplorerUrl(data);
  const actions: RequestActions = isPendingAgentIntentStatus(data.status)
    ? { kind: "pending", onReview, onReject }
    : {
        kind: "resolved",
        status: data.status,
        onOpenExplorer: explorerUrl ? () => onOpenUrl(explorerUrl) : undefined,
      };
  return {
    status: "ready",
    request: toRequest(
      data,
      { sender: senderAccountName, recipient: recipientAccountName },
      usdValueOf,
    ),
    actions,
  };
}
