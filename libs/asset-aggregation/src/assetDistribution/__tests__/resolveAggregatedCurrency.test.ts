import type { DistributionItem } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { resolveAggregatedCurrency } from "../resolveAggregatedCurrency";

const ethereum = getCryptoCurrencyById("ethereum");
const base = getCryptoCurrencyById("base");
const polygon = getCryptoCurrencyById("polygon");
const bitcoin = getCryptoCurrencyById("bitcoin");
const polkadot = getCryptoCurrencyById("polkadot");
const assetHub = getCryptoCurrencyById("assethub_polkadot");

function itemOf(
  currency: DistributionItem["currency"],
  networkCurrencies: DistributionItem["currency"][],
) {
  return {
    currency,
    networks: networkCurrencies.map(networkCurrency => ({ currency: networkCurrency })),
  } as unknown as DistributionItem;
}

describe("resolveAggregatedCurrency", () => {
  const list = [
    itemOf(ethereum, [ethereum, base]),
    itemOf(polkadot, [polkadot, assetHub]),
    itemOf(polygon, [polygon]),
  ];

  it("returns the aggregated currency of the item whose networks hold the currency", () => {
    expect(resolveAggregatedCurrency(list, base)).toBe(ethereum);
  });

  it("returns Polkadot for an Asset Hub currency", () => {
    expect(resolveAggregatedCurrency(list, assetHub)).toBe(polkadot);
  });

  it("returns the currency itself when it is the aggregated currency", () => {
    expect(resolveAggregatedCurrency(list, polygon)).toBe(polygon);
  });

  it("falls back to the given currency when no item holds it", () => {
    expect(resolveAggregatedCurrency(list, bitcoin)).toBe(bitcoin);
  });

  it("falls back to the given currency when the distribution is empty", () => {
    expect(resolveAggregatedCurrency([], base)).toBe(base);
  });
});
