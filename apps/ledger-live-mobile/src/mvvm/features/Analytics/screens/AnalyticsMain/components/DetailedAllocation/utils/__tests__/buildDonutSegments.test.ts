import type { DistributionItem } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { buildDonutSegments } from "../buildDonutSegments";

const mockBitcoinCurrency = getCryptoCurrencyById("bitcoin");
const mockEthereumCurrency = getCryptoCurrencyById("ethereum");

const item = (currency: DistributionItem["currency"], distribution: number): DistributionItem => ({
  currency,
  distribution,
  amount: 1,
  accounts: [],
});

describe("buildDonutSegments", () => {
  it("creates one segment per asset, weighted by its share", () => {
    const segments = buildDonutSegments([
      item(mockBitcoinCurrency, 0.6),
      item(mockEthereumCurrency, 0.4),
    ]);

    expect(segments).toEqual([
      expect.objectContaining({ id: mockBitcoinCurrency.id, label: "Bitcoin", value: 0.6 }),
      expect.objectContaining({ id: mockEthereumCurrency.id, label: "Ethereum", value: 0.4 }),
    ]);
  });

  it("colors each segment with its currency color", () => {
    const [segment] = buildDonutSegments([item(mockBitcoinCurrency, 1)]);

    expect(segment.color).toBe(mockBitcoinCurrency.color);
  });

  it("keeps an asset without any share, weighted zero, so its row still maps to a segment", () => {
    const segments = buildDonutSegments([
      item(mockBitcoinCurrency, 1),
      item(mockEthereumCurrency, 0),
    ]);

    expect(segments).toEqual([
      expect.objectContaining({ id: mockBitcoinCurrency.id, value: 1 }),
      expect.objectContaining({ id: mockEthereumCurrency.id, value: 0 }),
    ]);
  });

  it("returns no segment for an empty distribution", () => {
    expect(buildDonutSegments([])).toEqual([]);
  });
});
