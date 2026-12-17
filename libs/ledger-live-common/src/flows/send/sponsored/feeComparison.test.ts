import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import type {
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import {
  compareFeeOptions,
  displayedFiatSavings,
  showsBaseline,
  type QuotedFeeOption,
} from "./feeComparison";
import { USDT_FEE_ASSET } from "./fixtures/usdt";

const TRX_UNIT = getCryptoCurrencyById("tron").units[0];
const USD_UNIT = getFiatCurrencyByTicker("USD").units[0];
const TRX_FEE_ASSET: SponsoredFeeAsset = { type: "native", unit: TRX_UNIT };

/** Cents per base unit. */
type Rates = Partial<Record<"TRX" | "USDT", number>>;
const DEFAULT_RATES: Rates = { TRX: 25e-6, USDT: 1e-4 };

const valueInFiatWith = (rates: Rates) => (asset: SponsoredFeeAsset, amount: bigint) => {
  const rate = rates[asset.unit?.code as "TRX" | "USDT"];
  return rate === undefined ? null : new BigNumber(amount.toString()).times(rate);
};

const quote = (
  feeAsset: SponsoredFeeAsset,
  value: bigint,
  { originalValue = 16_000_000n, rentPayment = 0n, transfer = 0n } = {},
): SponsoredFeeQuote => ({
  feeAsset,
  value,
  originalValue,
  networkFees: { rentPayment, transfer },
  topUp: { total: 0n, forPayment: 0n },
});

const option = (
  id: string,
  q: SponsoredFeeQuote | null,
  live = true,
  affordable = true,
): QuotedFeeOption => ({ id, quote: q, live, affordable });

const compare = (options: QuotedFeeOption[], rates: Rates = DEFAULT_RATES) =>
  compareFeeOptions({
    options,
    nativeUnit: TRX_UNIT,
    fiatUnit: USD_UNIT,
    valueInFiat: valueInFiatWith(rates),
  });

const byId = (comparison: ReturnType<typeof compare>, id: string) =>
  comparison.options.find(o => o.id === id);

describe("compareFeeOptions", () => {
  it("prices a TRX option all in: rent plus the network fees, in TRX", () => {
    const trx = quote(TRX_FEE_ASSET, 2_000_000n, { rentPayment: 268_000n, transfer: 100_000n });

    const result = byId(compare([option("tronify-trx", trx)]), "tronify-trx");

    expect(result?.cost.parts).toEqual([{ unit: TRX_UNIT, amount: new BigNumber(2_368_000) }]);
    expect(result?.cost.fiat).toEqual(new BigNumber(2_368_000).times(25e-6));
  });

  it("shows a USDT option as its rent in USDT plus the TRX it burns", () => {
    const usdt = quote(USDT_FEE_ASSET, 3_200_000n, { rentPayment: 268_000n });

    const result = byId(compare([option("tronify", usdt)]), "tronify");

    expect(result?.cost.parts.map(part => [part.unit.code, part.amount.toNumber()])).toEqual([
      ["USDT", 3_200_000],
      ["TRX", 268_000],
    ]);
  });

  it.each([
    ["cheaper", 3_000_000n, "cheaper"],
    ["dearer", 5_000_000n, "dearer"],
    ["equal", 4_000_000n, "equal"],
  ] as const)("finds a %s option against Regular in fiat", (_, value, expected) => {
    const comparison = compare([option("tronify", quote(USDT_FEE_ASSET, value))]);

    expect(byId(comparison, "tronify")).toMatchObject({ vsRegular: expected, comparedIn: "fiat" });
  });

  it("treats a 400.4-cent option as equal to a 400-cent Regular fee, both shown as $4.00", () => {
    const comparison = compare([option("tronify", quote(USDT_FEE_ASSET, 4_004_000n))]);

    expect(byId(comparison, "tronify")).toMatchObject({ vsRegular: "equal", savingsFiat: null });
  });

  it("saves 93 cents between a 412.1-cent Regular fee ($4.12) and a 319.9-cent option ($3.19)", () => {
    const regularOf412Point1Cents = 16_484_000n;
    const comparison = compare([
      option(
        "tronify",
        quote(USDT_FEE_ASSET, 3_199_000n, { originalValue: regularOf412Point1Cents }),
      ),
    ]);

    expect(byId(comparison, "tronify")?.savingsFiat).toEqual(new BigNumber(93));
  });

  it("counts zero network fees as zero fiat, even without a TRX rate", () => {
    const comparison = compare([option("tronify", quote(USDT_FEE_ASSET, 3_200_000n))], {
      USDT: 1e-4,
    });

    expect(byId(comparison, "tronify")?.cost).toEqual({
      parts: [{ unit: USDT_FEE_ASSET.unit, amount: new BigNumber(3_200_000) }],
      fiat: new BigNumber(320),
    });
  });

  it("compares in TRX when TRX has no rate and both fees are in TRX", () => {
    const comparison = compare(
      [option("tronify-trx", quote(TRX_FEE_ASSET, 2_000_000n, { rentPayment: 268_000n }))],
      {},
    );

    expect(byId(comparison, "tronify-trx")).toMatchObject({
      vsRegular: "cheaper",
      comparedIn: "native",
      savingsFiat: null,
    });
  });

  it("can't compare a USDT option when USDT has no rate", () => {
    const comparison = compare([option("tronify", quote(USDT_FEE_ASSET, 3_200_000n))], {
      TRX: 25e-6,
    });

    expect(byId(comparison, "tronify")).toMatchObject({ vsRegular: null, comparedIn: null });
  });

  it.each([
    ["USDT", { TRX: 25e-6 }],
    ["TRX", { USDT: 1e-4 }],
  ] as const)(
    "shows both parts of a USDT fee that burns TRX, unpriced and uncompared, without a %s rate",
    (_, rates) => {
      const usdt = quote(USDT_FEE_ASSET, 3_200_000n, { rentPayment: 268_000n });

      const result = byId(compare([option("tronify", usdt)], rates), "tronify");

      expect(result?.cost.parts).toHaveLength(2);
      expect(result).toMatchObject({
        cost: { fiat: null },
        vsRegular: null,
        savingsFiat: null,
      });
    },
  );

  describe("the Regular baseline", () => {
    const usdt = quote(USDT_FEE_ASSET, 3_200_000n, { originalValue: 16_000_000n });
    const trx = quote(TRX_FEE_ASSET, 2_000_000n, { originalValue: 17_000_000n });

    it("is the first live quote in list order", () => {
      const comparison = compare([option("tronify", usdt), option("tronify-trx", trx)]);

      expect(comparison.baseline).toBe(16_000_000n);
    });

    it("comes from the second option while the first is still loading", () => {
      const comparison = compare([option("tronify", null), option("tronify-trx", trx)]);

      expect(comparison.baseline).toBe(17_000_000n);
    });

    it("skips an expired first offer", () => {
      const comparison = compare([option("tronify", usdt, false), option("tronify-trx", trx)]);

      expect(comparison.baseline).toBe(17_000_000n);
    });

    it("shows Regular from the first quote, comparing nothing, when none is live", () => {
      const comparison = compare([
        option("tronify", usdt, false),
        option("tronify-trx", trx, false),
      ]);

      expect(comparison.baseline).toBeNull();
      expect(comparison.regular?.parts[0].amount).toEqual(new BigNumber(16_000_000));
      expect(comparison.options.every(o => o.vsRegular === null)).toBe(true);
    });
  });

  it("compares only the live option when its sibling has expired", () => {
    const comparison = compare([
      option("tronify", quote(USDT_FEE_ASSET, 3_000_000n)),
      option("tronify-trx", quote(TRX_FEE_ASSET, 2_000_000n), false),
    ]);

    expect(byId(comparison, "tronify")).toMatchObject({ vsRegular: "cheaper" });
    expect(byId(comparison, "tronify-trx")).toMatchObject({
      vsRegular: null,
      comparedIn: null,
      savingsFiat: null,
    });
  });

  describe("the cheapest option", () => {
    it("is the lowest displayed cost among live options at most as dear as Regular", () => {
      const comparison = compare([
        option("tronify", quote(USDT_FEE_ASSET, 3_000_000n)),
        option("tronify-trx", quote(TRX_FEE_ASSET, 8_000_000n)),
      ]);

      expect(comparison.cheapestOptionId).toBe("tronify-trx");
    });

    it("goes to the option equal to Regular", () => {
      const comparison = compare([option("tronify", quote(USDT_FEE_ASSET, 4_000_000n))]);

      expect(comparison.cheapestOptionId).toBe("tronify");
    });

    it("is none when every option is dearer", () => {
      const comparison = compare([option("tronify", quote(USDT_FEE_ASSET, 5_000_000n))]);

      expect(comparison.cheapestOptionId).toBeNull();
    });

    it("goes to TRX on a tie between the two options", () => {
      const comparison = compare([
        option("tronify", quote(USDT_FEE_ASSET, 3_000_000n)),
        option("tronify-trx", quote(TRX_FEE_ASSET, 12_000_000n)),
      ]);

      expect(comparison.cheapestOptionId).toBe("tronify-trx");
    });

    it("skips a cheaper option the account can't pay, which still shows its cost and saving", () => {
      const comparison = compare([
        option("tronify", quote(USDT_FEE_ASSET, 3_000_000n)),
        option("tronify-trx", quote(TRX_FEE_ASSET, 2_000_000n), true, false),
      ]);

      expect(comparison.cheapestOptionId).toBe("tronify");
      expect(byId(comparison, "tronify-trx")).toMatchObject({
        vsRegular: "cheaper",
        savingsFiat: new BigNumber(350),
      });
    });

    it("is none when the account can pay no option", () => {
      const comparison = compare([
        option("tronify", quote(USDT_FEE_ASSET, 3_000_000n), true, false),
      ]);

      expect(comparison.cheapestOptionId).toBeNull();
    });

    it("leaves out an expired option", () => {
      const comparison = compare([
        option("tronify", quote(USDT_FEE_ASSET, 3_000_000n)),
        option("tronify-trx", quote(TRX_FEE_ASSET, 2_000_000n), false),
      ]);

      expect(comparison.cheapestOptionId).toBe("tronify");
    });
  });
});

describe("displayedFiatSavings", () => {
  it("is none between 300.9 and 300.1 cents, both shown as $3.00", () => {
    expect(displayedFiatSavings(new BigNumber(300.9), new BigNumber(300.1), USD_UNIT)).toBeNull();
  });

  it("is one cent between 300.1 and 299.9 cents, shown as $3.00 and $2.99", () => {
    expect(displayedFiatSavings(new BigNumber(300.1), new BigNumber(299.9), USD_UNIT)).toEqual(
      new BigNumber(1),
    );
  });
});

describe("showsBaseline", () => {
  const regular = { parts: [{ unit: TRX_UNIT, amount: new BigNumber(16_000_000) }], fiat: null };
  const pricedRegular = { ...regular, fiat: new BigNumber(400) };
  const check = (overrides: Partial<Parameters<typeof showsBaseline>[0]>) =>
    showsBaseline({
      regular: pricedRegular,
      comparedIn: "fiat",
      shownAmount: new BigNumber(16_000_000),
      shownFiat: new BigNumber(400),
      nativeUnit: TRX_UNIT,
      fiatUnit: USD_UNIT,
      ...overrides,
    });

  it("holds when the shown fee displays as the baseline in fiat", () => {
    expect(check({ shownFiat: new BigNumber(400.2) })).toBe(true);
  });

  it("fails when the shown fee displays differently in fiat", () => {
    expect(check({ shownFiat: new BigNumber(200) })).toBe(false);
  });

  it("compares the TRX amounts when the comparison was in TRX", () => {
    expect(check({ regular, comparedIn: "native", shownFiat: null })).toBe(true);
    expect(check({ regular, comparedIn: "native", shownAmount: new BigNumber(8_000_000) })).toBe(
      false,
    );
  });
});
