import type { DistributionItem } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { buildAllocationSegments } from "../buildAllocationSegments";

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");

const item = (currency: DistributionItem["currency"], distribution: number): DistributionItem => ({
  currency,
  distribution,
  amount: 1,
  accounts: [],
});

const BLACK = "#000000";

describe("buildAllocationSegments", () => {
  it("creates one segment per asset, weighted by its share", () => {
    const segments = buildAllocationSegments([item(bitcoin, 0.6), item(ethereum, 0.4)], BLACK);

    expect(segments).toEqual([
      expect.objectContaining({ id: bitcoin.id, value: 0.6 }),
      expect.objectContaining({ id: ethereum.id, value: 0.4 }),
    ]);
  });

  it("labels each segment with the ticker", () => {
    const segments = buildAllocationSegments([item(bitcoin, 1)], BLACK);

    expect(segments[0].label).toBe("BTC");
  });

  it("keeps the color of the asset when it stands out from the background", () => {
    const segments = buildAllocationSegments([item(bitcoin, 1)], BLACK);

    expect(segments[0].color).toBe(bitcoin.color);
  });

  it("changes a color that is too close to the background", () => {
    const segments = buildAllocationSegments([item(bitcoin, 1)], bitcoin.color);

    expect(segments[0].color).not.toBe(bitcoin.color);
  });

  it("keeps an asset without any share, weighted zero, so the legend still lists it", () => {
    const segments = buildAllocationSegments([item(bitcoin, 1), item(ethereum, 0)], BLACK);

    expect(segments).toEqual([
      expect.objectContaining({ id: bitcoin.id, value: 1 }),
      expect.objectContaining({ id: ethereum.id, value: 0 }),
    ]);
  });
});
