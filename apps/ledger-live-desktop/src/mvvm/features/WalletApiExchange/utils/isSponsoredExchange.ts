import type { SwapUiRequest } from "@ledgerhq/live-common/wallet-api/Exchange/uiRequests";

export function isSponsoredExchange({
  sponsored,
  transaction,
}: SwapUiRequest): boolean | undefined {
  return sponsored ?? ("sponsored" in transaction ? transaction.sponsored : undefined);
}
