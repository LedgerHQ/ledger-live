import type { DistributionItem } from "@ledgerhq/types-live";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { buildAllocationRows, buildOthersRow } from "../buildAllocationRows";

const mockBitcoinCurrency = getCryptoCurrencyById("bitcoin");
const usd = getFiatCurrencyByTicker("USD").units[0];

const bitcoin = (overrides: Partial<DistributionItem> = {}): DistributionItem => ({
  currency: mockBitcoinCurrency,
  distribution: 0.375,
  amount: 150_000_000,
  countervalue: 123_450,
  accounts: [],
  ...overrides,
});

const withRegularSpaces = (text: string) => text.replace(/\s/g, " ");

const build = (distribution: DistributionItem[], discreet = false) =>
  buildAllocationRows({ distribution, counterValueUnit: usd, locale: "en", discreet });

describe("buildAllocationRows", () => {
  it("formats the share as a percentage with at most two decimals", () => {
    const labels = build([
      bitcoin({ distribution: 0.375 }),
      bitcoin({ distribution: 1 / 3 }),
      bitcoin({ distribution: 0.02 }),
    ]).map(({ percentLabel }) => percentLabel);

    expect(labels).toEqual(["37.5%", "33.33%", "2%"]);
  });

  it("formats the amount in the currency unit and the countervalue in the counter value unit", () => {
    const [row] = build([bitcoin()]);

    expect(withRegularSpaces(row.description)).toBe("1.5 BTC");
    expect(withRegularSpaces(row.formattedCountervalue)).toBe("$1,234.50");
  });

  it("shows a dash when an asset is held but has no price", () => {
    const [row] = build([bitcoin({ countervalue: 0 })]);

    expect(row.formattedCountervalue).toBe("-");
  });

  it("shows a dash when the price of a held asset is missing", () => {
    const [row] = build([bitcoin({ countervalue: undefined })]);

    expect(row.formattedCountervalue).toBe("-");
  });

  it("shows zero when nothing is held", () => {
    const [row] = build([bitcoin({ amount: 0, countervalue: 0 })]);

    expect(withRegularSpaces(row.formattedCountervalue)).toBe("$0.00");
  });

  it("hides the amounts in discreet mode", () => {
    const [row] = build([bitcoin()], true);

    expect(row.description).not.toContain("1.5");
    expect(row.formattedCountervalue).not.toContain("1,234");
  });
});

describe("buildOthersRow", () => {
  const litecoin = getCryptoCurrencyById("litecoin");

  const buildOthers = (grouped: DistributionItem[], discreet = false) =>
    buildOthersRow({
      grouped,
      counterValueUnit: usd,
      locale: "en",
      discreet,
      id: "others",
      name: "Other",
      description: "2 assets",
    });

  const smallAssets = [
    bitcoin({ distribution: 0.0004, countervalue: 6_000 }),
    bitcoin({ currency: litecoin, distribution: 0.0003, countervalue: 4_000 }),
  ];

  it("adds up the fiat value of the grouped assets", () => {
    const row = buildOthers(smallAssets);

    expect(withRegularSpaces(row.formattedCountervalue)).toBe("$100.00");
  });

  it("adds up the share of the grouped assets", () => {
    expect(buildOthers(smallAssets).percentLabel).toBe("0.07%");
  });

  it("shows a dash when the grouped assets are held but have no price", () => {
    const row = buildOthers([bitcoin({ countervalue: 0, distribution: 0 })]);

    expect(row.formattedCountervalue).toBe("-");
  });

  it("shows zero when the grouped assets are not held", () => {
    const row = buildOthers([bitcoin({ amount: 0, countervalue: 0, distribution: 0 })]);

    expect(withRegularSpaces(row.formattedCountervalue)).toBe("$0.00");
  });

  it("hides the fiat value in discreet mode", () => {
    const row = buildOthers(smallAssets, true);

    expect(row.formattedCountervalue).not.toContain("100");
  });
});
