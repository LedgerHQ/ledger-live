import { useCallback } from "react";
import { Linking } from "react-native";
import { useGetAgentIntentQuery } from "@domain/api-agent-intent";
import type { AgentIntentId } from "@domain/entity-agent-intent";
import { transactionExplorerUrl } from "@features/flow-agent-intent-review";

export function useTransactionExplorer(
  intentId: AgentIntentId,
  submittedTransactionId: string | undefined,
): (() => void) | undefined {
  const { data: record } = useGetAgentIntentQuery(intentId);
  const explorerUrl = record ? transactionExplorerUrl(record, submittedTransactionId) : undefined;
  const openExplorer = useCallback(() => {
    if (explorerUrl) void Linking.openURL(explorerUrl);
  }, [explorerUrl]);
  return explorerUrl ? openExplorer : undefined;
}
