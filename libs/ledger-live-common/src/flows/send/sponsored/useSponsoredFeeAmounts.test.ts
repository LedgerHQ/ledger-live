/**
 * @jest-environment jsdom
 */
import { renderHook } from "@testing-library/react";
import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import type {
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import { formatFiatSavings } from "./feeAmounts";
import { USDT_FEE_ASSET } from "./fixtures/usdt";
import { useSponsoredFeeAmounts } from "./useSponsoredFeeAmounts";
import type { SponsoredOffer } from "./useSponsoredFeeQuote";

const TRX_UNIT = getCryptoCurrencyById("tron").units[0];
const USD_UNIT = getFiatCurrencyByTicker("USD").units[0];
const TRX_FEE_ASSET: SponsoredFeeAsset = { type: "native", unit: TRX_UNIT };
const REGULAR_OF_400_CENTS = 16_000_000n;

const CENTS_PER_BASE_UNIT: Record<string, number> = { TRX: 25e-6, USDT: 1e-4 };
const valueInFiat = (asset: SponsoredFeeAsset, amount: bigint) =>
  new BigNumber(amount.toString()).times(CENTS_PER_BASE_UNIT[asset.unit?.code ?? ""]);

const quoteOf = (feeAsset: SponsoredFeeAsset, value: bigint): SponsoredFeeQuote => ({
  feeAsset,
  value,
  originalValue: REGULAR_OF_400_CENTS,
  networkFees: { rentPayment: 0n, transfer: 0n },
  topUp: { total: 0n, forPayment: 0n },
});

const offerOf = (id: string, quote: SponsoredFeeQuote): SponsoredOffer => ({
  id,
  feeAsset: quote.feeAsset,
  quote,
  quotedAt: 0,
  state: "live",
  feeTokenAccount: null,
});

const DEARER_USDT = offerOf("tronify", quoteOf(USDT_FEE_ASSET, 5_000_000n));
const CHEAPER_USDT = offerOf("tronify", quoteOf(USDT_FEE_ASSET, 3_000_000n));
const CHEAPER_TRX = offerOf("tronify-trx", quoteOf(TRX_FEE_ASSET, 2_000_000n));

type Params = Parameters<typeof useSponsoredFeeAmounts>[0];

const baseParams: Params = {
  offers: [DEARER_USDT, CHEAPER_TRX],
  shortfalls: {},
  valueInFiat,
  committedOfferId: null,
  nativeUnit: TRX_UNIT,
  fiatUnit: USD_UNIT,
  shownRegularFee: new BigNumber(REGULAR_OF_400_CENTS.toString()),
  locale: "en",
};

const render = (overrides: Partial<Params> = {}) =>
  renderHook(() => useSponsoredFeeAmounts({ ...baseParams, ...overrides }));

const savingsOf = (cents: number) => formatFiatSavings(new BigNumber(cents), USD_UNIT, "en");

describe("useSponsoredFeeAmounts", () => {
  it("formats every offer next to Regular", () => {
    const { result } = render();

    expect(Object.keys(result.current.feeOptionAmounts?.options ?? {})).toEqual([
      "tronify",
      "tronify-trx",
    ]);
    expect(result.current.feeOptionAmounts?.savings).toEqual({
      tronify: null,
      "tronify-trx": savingsOf(350),
    });
  });

  it("has nothing to show without the account's unit", () => {
    const { result } = render({ nativeUnit: null });

    expect(result.current.comparison).toBeNull();
    expect(result.current.feeOptionAmounts).toBeNull();
  });

  describe("the committed offer", () => {
    it("pairs its amounts with Regular's", () => {
      const { result } = render({ committedOfferId: "tronify-trx" });

      expect(result.current.sponsoredFeeAmounts).toEqual({
        sponsored: result.current.feeOptionAmounts?.options["tronify-trx"],
        standard: result.current.feeOptionAmounts?.standard,
      });
      expect(result.current.savingsFiatFormatted).toBe(savingsOf(350));
    });

    it("shows no badge on a dearer USDT pick, even with a cheaper TRX option", () => {
      const { result } = render({ committedOfferId: "tronify" });

      expect(result.current.savingsFiatFormatted).toBeNull();
    });

    it("keeps its fee but claims no saving once expired, even with a live sibling", () => {
      const { result } = render({
        offers: [CHEAPER_USDT, { ...CHEAPER_TRX, state: "expired" }],
        committedOfferId: "tronify-trx",
      });

      expect(result.current.sponsoredFeeAmounts?.sponsored).toMatchObject({ originalValue: null });
      expect(result.current.savingsFiatFormatted).toBeNull();
    });

    it("has no amounts on Regular", () => {
      const { result } = render();

      expect(result.current.sponsoredFeeAmounts).toBeNull();
      expect(result.current.savingsFiatFormatted).toBeNull();
    });
  });

  describe("the nudge", () => {
    it("points to the cheapest option with what it saves", () => {
      const { result } = render({ offers: [CHEAPER_USDT, CHEAPER_TRX] });

      expect(result.current.nudgeOfferId).toBe("tronify-trx");
      expect(result.current.nudgeSavingsFiatFormatted).toBe(savingsOf(350));
    });

    it("points to the next option that saves when the cheapest can't be paid", () => {
      const { result } = render({
        offers: [CHEAPER_USDT, CHEAPER_TRX],
        shortfalls: { "tronify-trx": "native" },
      });

      expect(result.current.nudgeOfferId).toBe("tronify");
      expect(result.current.nudgeSavingsFiatFormatted).toBe(savingsOf(100));
    });

    it.each<[string, Partial<Params>]>([
      ["the only option left is dearer", { shortfalls: { "tronify-trx": "native" } }],
      [
        "no option can be paid",
        {
          offers: [CHEAPER_USDT, CHEAPER_TRX],
          shortfalls: { tronify: "feeToken", "tronify-trx": "native" },
        },
      ],
    ])("points nowhere when %s", (_, overrides) => {
      const { result } = render(overrides);

      expect(result.current.nudgeOfferId).toBeNull();
      expect(result.current.nudgeSavingsFiatFormatted).toBeNull();
    });

    it("claims no saving when the Amount screen shows a $2 Regular fee against a $4 baseline", () => {
      const { result } = render({ shownRegularFee: new BigNumber(8_000_000) });

      expect(result.current.nudgeOfferId).toBe("tronify-trx");
      expect(result.current.nudgeSavingsFiatFormatted).toBeNull();
    });

    it("claims the saving when the shown Regular fee displays as the baseline", () => {
      const { result } = render({ shownRegularFee: new BigNumber(16_000_400) });

      expect(result.current.nudgeSavingsFiatFormatted).toBe(savingsOf(350));
    });

    it("claims no saving before the Amount screen shows a Regular fee", () => {
      const { result } = render({ shownRegularFee: null });

      expect(result.current.nudgeSavingsFiatFormatted).toBeNull();
    });

    it("points nowhere when every option is dearer", () => {
      const { result } = render({ offers: [DEARER_USDT] });

      expect(result.current.nudgeOfferId).toBeNull();
      expect(result.current.nudgeSavingsFiatFormatted).toBeNull();
    });
  });
});
