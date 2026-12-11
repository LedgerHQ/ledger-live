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
  it("identifies each row by its currency", () => {
    const [row] = build([bitcoin()]);

    expect(row).toMatchObject({
      id: mockBitcoinCurrency.id,
      name: mockBitcoinCurrency.name,
      currency: mockBitcoinCurrency,
    });
  });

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

  it("falls back to a zero countervalue when none is available", () => {
    const [row] = build([bitcoin({ countervalue: undefined })]);

    expect(withRegularSpaces(row.formattedCountervalue)).toBe("$0.00");
  });

  it("hides the amounts in discreet mode", () => {
    const [row] = build([bitcoin()], true);

    expect(row.description).not.toContain("1.5");
    expect(row.formattedCountervalue).not.toContain("1,234");
  });

  it("keeps the order of the distribution", () => {
    const rows = build([bitcoin({ distribution: 0.2 }), bitcoin({ distribution: 0.8 })]);

    expect(rows.map(({ percentLabel }) => percentLabel)).toEqual(["20%", "80%"]);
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

  it("uses the id, the name and the description it is given", () => {
    const row = buildOthers(smallAssets);

    expect(row).toMatchObject({ id: "others", name: "Other", description: "2 assets" });
  });

  it("stands for no single currency", () => {
    expect(buildOthers(smallAssets).currency).toBeUndefined();
  });

  it("adds up the fiat value of the grouped assets", () => {
    const row = buildOthers(smallAssets);

    expect(withRegularSpaces(row.formattedCountervalue)).toBe("$100.00");
  });

  it("adds up the share of the grouped assets", () => {
    expect(buildOthers(smallAssets).percentLabel).toBe("0.07%");
  });

  it("falls back to a zero fiat value when the grouped assets have none", () => {
    const row = buildOthers([bitcoin({ countervalue: undefined, distribution: 0 })]);

    expect(withRegularSpaces(row.formattedCountervalue)).toBe("$0.00");
  });

  it("hides the fiat value in discreet mode", () => {
    const row = buildOthers(smallAssets, true);

    expect(row.formattedCountervalue).not.toContain("100");
  });
});
