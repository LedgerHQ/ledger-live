import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { DistributionItem } from "@ledgerhq/types-live";

/**
 * Returns the currency the portfolio shows an asset under: the one of the distribution item
 * that holds `currency` on one of its networks (ETH on Base is shown as Ethereum).
 * Falls back to `currency` itself when no item holds it.
 */
export function resolveAggregatedCurrency(
  distributionList: readonly DistributionItem[],
  currency: CryptoOrTokenCurrency,
): CryptoOrTokenCurrency {
  const item = distributionList.find(({ networks }) =>
    networks?.some(network => network.currency.id === currency.id),
  );
  return item?.currency ?? currency;
}
