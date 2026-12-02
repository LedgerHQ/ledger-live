import { useEffect } from "react";
import { useGetAgentIntentQuery } from "@domain/api-agent-intent";
import type { AgentIntentRecord } from "@domain/entity-agent-intent";
import { useTranslation } from "@shared/i18n";
import { summarizeIntent } from "../../logic/intentSummary";
import { swapProviderDisplay } from "../../logic/providers";
import type {
  IntentRequestProps,
  IntentRequestViewProps,
  RequestData,
} from "./IntentRequest.types";

function toRequest(record: AgentIntentRecord): RequestData {
  const summary = summarizeIntent(record);
  const { intent } = record;
  if (summary.kind === "send" && intent.type === "send") {
    return {
      kind: "send",
      send: { ...summary.asset, account: intent.sender },
      recipient: intent.recipient,
      description: intent.description,
    };
  }
  if (summary.kind === "swap" && intent.type === "swap") {
    const account = intent.sender;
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
  const { data, isLoading, refetch } = useGetAgentIntentQuery(intentId);
  const intentType = data?.intent.type;

  useEffect(() => {
    if (intentType === "swap") onTitleChange(t("agentIntent.request.swapTitle"));
    else if (intentType === "send") onTitleChange(t("agentIntent.request.sendTitle"));
  }, [intentType, onTitleChange, t]);

  if (isLoading) return { status: "loading" };
  if (!data) return { status: "error", onRetry: refetch };
  return { status: "ready", request: toRequest(data), onReview, onReject };
}
