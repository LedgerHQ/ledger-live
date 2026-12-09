import type { AgentIntentRecord } from "@domain/entity-agent-intent";
import {
  findCryptoCurrencyById,
  getDefaultExplorerView,
  getTransactionExplorer,
} from "@domain/entity-currency-crypto";

export function transactionExplorerUrl({ intent, context }: AgentIntentRecord): string | undefined {
  const transactionId = context?.transactionId;
  if (!transactionId || (intent.type !== "send" && intent.type !== "swap")) return undefined;
  const currency = findCryptoCurrencyById(intent.network);
  return currency
    ? getTransactionExplorer(getDefaultExplorerView(currency), transactionId)
    : undefined;
}
