import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useGetAgentIntentQuery } from "@domain/api-agent-intent";
import type { AgentIntentRecord } from "@domain/entity-agent-intent";
import { useTranslation } from "@shared/i18n";
import { formatIntentAddress, summarizeIntent } from "@features/platform-agent-intent";
import { swapProviderDisplay } from "./providers";
import { selectSenderAccountName, type SenderAccountState } from "./senderAccountName";
import type {
  IntentRequestProps,
  IntentRequestViewProps,
  RequestData,
} from "./IntentRequest.types";

function toRequest(record: AgentIntentRecord, senderAccountName?: string): RequestData {
  const summary = summarizeIntent(record);
  const { intent } = record;
  if (summary.kind === "send" && intent.type === "send") {
    return {
      kind: "send",
      send: {
        ...summary.asset,
        account: senderAccountName ?? formatIntentAddress(intent.sender, intent.network),
      },
      recipient: formatIntentAddress(intent.recipient, intent.network),
      memo: intent.memo,
      description: intent.description,
    };
  }
  if (summary.kind === "swap" && intent.type === "swap") {
    const account = senderAccountName ?? formatIntentAddress(intent.sender, intent.network);
    return {
      kind: "swap",
      send: { ...summary.from, account },
      receive: { ...summary.to, account },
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
}: IntentRequestProps): IntentRequestViewProps {
  const { t } = useTranslation();
  const { data, isLoading, isFetching, refetch } = useGetAgentIntentQuery(intentId);
  const intentType = data?.intent.type;
  const senderAccountName = useSelector((state: SenderAccountState) => {
    const intent = data?.intent;
    if (intent?.type !== "send" && intent?.type !== "swap") return undefined;
    const sender = formatIntentAddress(intent.sender, intent.network);
    return selectSenderAccountName(state, intent.network, sender);
  });

  useEffect(() => {
    if (intentType === "swap") onTitleChange(t("agentIntent.request.swapTitle"));
    else if (intentType === "send") onTitleChange(t("agentIntent.request.sendTitle"));
  }, [intentType, onTitleChange, t]);

  if (isLoading || (isFetching && !data)) return { status: "loading" };
  if (!data) return { status: "error", onRetry: refetch };
  return { status: "ready", request: toRequest(data, senderAccountName), onReview, onReject };
}
