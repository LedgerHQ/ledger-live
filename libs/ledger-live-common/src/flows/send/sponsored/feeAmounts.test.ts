import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { formatFeeCurrencyAmount } from "../utils/networkFeesDisplay";
import { formatFeeCost, formatFeeOptionAmounts, formatFiatSavings } from "./feeAmounts";
import type { FeeComparison, FeeOptionComparison } from "./feeComparison";
import { USDT_FEE_ASSET } from "./fixtures/usdt";

const TRX_UNIT = getCryptoCurrencyById("tron").units[0];
const USDT_UNIT = USDT_FEE_ASSET.unit!;
const USD_UNIT = getFiatCurrencyByTicker("USD").units[0];
const usd = (cents: number) => formatFeeCurrencyAmount(USD_UNIT, new BigNumber(cents), "en");
const crypto = (unit: typeof TRX_UNIT, amount: number) =>
  formatFeeCurrencyAmount(unit, new BigNumber(amount), "en");

const REGULAR = {
  parts: [{ unit: TRX_UNIT, amount: new BigNumber(6_430_000) }],
  fiat: new BigNumber(412),
};

const usdtOption = (overrides: Partial<FeeOptionComparison> = {}): FeeOptionComparison => ({
  id: "tronify",
  cost: {
    parts: [
      { unit: USDT_UNIT, amount: new BigNumber(3_200_000) },
      { unit: TRX_UNIT, amount: new BigNumber(268_000) },
    ],
    fiat: new BigNumber(320),
  },
  vsRegular: "cheaper",
  comparedIn: "fiat",
  savingsFiat: new BigNumber(92),
  rentFiat: new BigNumber(313),
  networkFeesFiat: new BigNumber(7),
  ...overrides,
});

const comparison = (options: FeeOptionComparison[]): FeeComparison => ({
  regular: REGULAR,
  baseline: 6_430_000n,
  options,
  cheapestOptionId: null,
});

describe("formatFeeCost", () => {
  it("leads with the fiat total and follows with every crypto part", () => {
    expect(formatFeeCost(usdtOption().cost, USD_UNIT, "en")).toEqual({
      value: usd(320),
      secondaryValue: `${crypto(USDT_UNIT, 3_200_000)} + ${crypto(TRX_UNIT, 268_000)}`,
    });
  });

  it("shows only the crypto parts without a fiat total", () => {
    expect(formatFeeCost({ ...usdtOption().cost, fiat: null }, USD_UNIT, "en")).toEqual({
      value: `${crypto(USDT_UNIT, 3_200_000)} + ${crypto(TRX_UNIT, 268_000)}`,
      secondaryValue: null,
    });
  });
});

describe("formatFeeOptionAmounts", () => {
  it("is null until Regular is known", () => {
    expect(formatFeeOptionAmounts({ ...comparison([]), regular: null }, USD_UNIT, "en")).toBeNull();
  });

  it("formats Regular and strikes it next to a cheaper option, in the unit compared", () => {
    expect(formatFeeOptionAmounts(comparison([usdtOption()]), USD_UNIT, "en")).toEqual({
      standard: { value: usd(412), secondaryValue: crypto(TRX_UNIT, 6_430_000) },
      options: {
        tronify: {
          value: usd(320),
          secondaryValue: `${crypto(USDT_UNIT, 3_200_000)} + ${crypto(TRX_UNIT, 268_000)}`,
          originalValue: usd(412),
        },
      },
      savings: { tronify: formatFiatSavings(new BigNumber(92), USD_UNIT, "en") },
    });
  });

  it("strikes Regular in TRX next to an option compared in TRX", () => {
    const trx = usdtOption({
      id: "tronify-trx",
      cost: { parts: [{ unit: TRX_UNIT, amount: new BigNumber(2_268_000) }], fiat: null },
      comparedIn: "native",
      savingsFiat: null,
    });

    const amounts = formatFeeOptionAmounts(comparison([trx]), USD_UNIT, "en");

    expect(amounts?.options["tronify-trx"].originalValue).toBe(crypto(TRX_UNIT, 6_430_000));
    expect(amounts?.savings["tronify-trx"]).toBeNull();
  });

  it.each(["equal", "dearer", null] as const)(
    "strikes nothing and saves nothing next to an option compared as %s",
    vsRegular => {
      const amounts = formatFeeOptionAmounts(
        comparison([usdtOption({ vsRegular, savingsFiat: null })]),
        USD_UNIT,
        "en",
      );

      expect(amounts?.options.tronify.originalValue).toBeNull();
      expect(amounts?.savings.tronify).toBeNull();
    },
  );
});
