/**
 * @jest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import type { Transaction } from "../../../generated/types";
import { USDT_FEE_ASSET } from "./fixtures/usdt";
import type { SponsoredShortfall } from "./offerAffordability";
import type { FeeOptionAmounts, FeePaymentLabels, FeePaymentOption } from "./types";
import { useFeePaymentOptions } from "./useFeePaymentOptions";
import {
  QUOTE_LIFETIME_MS,
  type SponsoredOffer,
  type SponsoredOfferState,
} from "./useSponsoredFeeQuote";

const NOW = 1_000_000;
const TRX_FEE_ASSET: SponsoredFeeAsset = {
  type: "native",
  unit: { name: "TRX", code: "TRX", magnitude: 6 },
};

const labels: FeePaymentLabels = {
  sponsored: "Pay with Tronify",
  sponsoredPaidIn: ticker => `Paid in ${ticker}`,
  regular: "Regular transfer",
  regularPaidIn: "Paid in TRX",
  shortfall: (shortfall, ticker) =>
    shortfall === "native" ? "Not enough TRX for the fees" : `Not enough ${ticker}`,
  quoteUnavailable: "No price right now",
};

const quoteOf = (feeAsset: SponsoredFeeAsset): SponsoredFeeQuote => ({
  feeAsset,
  value: 3_200_000n,
  originalValue: 13_000_000n,
  networkFees: { rentPayment: 0n, transfer: 0n },
  topUp: { total: 0n, forPayment: 0n },
});

const offerOf = (
  id: string,
  feeAsset: SponsoredFeeAsset,
  state: SponsoredOfferState,
): SponsoredOffer => ({
  id,
  feeAsset,
  quote: state === "withdrawn" || state === "loading" ? null : quoteOf(feeAsset),
  quotedAt: NOW,
  state,
  feeTokenAccount: null,
});
const usdtOffer = (state: SponsoredOfferState = "live") =>
  offerOf("tronify", USDT_FEE_ASSET, state);
const trxOffer = (state: SponsoredOfferState = "live") =>
  offerOf("tronify-trx", TRX_FEE_ASSET, state);

const feeOptionAmounts: FeeOptionAmounts = {
  standard: { value: "$4.12", secondaryValue: "16.48 TRX" },
  options: {
    tronify: { value: "$3.20", secondaryValue: "3.2 USDT", originalValue: "$4.12" },
    "tronify-trx": { value: "$0.80", secondaryValue: "3.2 TRX", originalValue: "$4.12" },
  },
  savings: { tronify: "$0.92", "tronify-trx": "$3.32" },
};

const selectOption = jest.fn();

type Params = Parameters<typeof useFeePaymentOptions>[0];

const baseParams: Params = {
  selectedFeeOptionId: "standard",
  offers: [usdtOffer(), trxOffer()],
  shortfalls: {},
  feeOptionAmounts,
  selectOption,
  labels,
};

const render = (overrides: Partial<Params> = {}) =>
  renderHook((params: Params) => useFeePaymentOptions(params), {
    initialProps: { ...baseParams, ...overrides },
  });

const byId = (options: readonly FeePaymentOption[], id: string) =>
  options.find(option => option.id === id);

const confirmIn = (result: { current: ReturnType<typeof useFeePaymentOptions> }) => {
  let confirmed: boolean | undefined;
  act(() => {
    confirmed = result.current.confirm();
  });
  return confirmed;
};

describe("useFeePaymentOptions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterEach(() => jest.useRealTimers());

  it("tells what each option takes from the account's own resources", () => {
    const withResources = (offer: SponsoredOffer, bandwidthFromAccount: string) => ({
      ...offer,
      quote: offer.quote && {
        ...offer.quote,
        resources: { energyFromAccount: "10000", bandwidthFromAccount },
      },
    });
    const { result } = render({
      offers: [withResources(usdtOffer(), "0"), withResources(trxOffer(), "345")],
      currency: getCryptoCurrencyById("tron"),
      transaction: {
        family: "tron",
        feeParameters: {
          energyEstimated: true,
          energyFromAccount: "12000",
          bandwidthFromAccount: "350",
        },
      } as unknown as Transaction,
      locale: "en-US",
    });

    expect(result.current.options.map(option => option.resources)).toEqual([
      { bandwidth: "0", energy: "10,000" },
      { bandwidth: "345", energy: "10,000" },
      { bandwidth: "350", energy: "12,000" },
    ]);
  });

  it("lists one row per offer, then Regular, each with its own ticker, fee and savings", () => {
    const { result } = render();

    expect(result.current.options).toEqual([
      {
        id: "tronify",
        label: "Pay with Tronify",
        paidInLabel: "Paid in USDT",
        fee: feeOptionAmounts.options.tronify,
        savings: "$0.92",
        selected: false,
        disabled: false,
        note: null,
        resources: null,
      },
      {
        id: "tronify-trx",
        label: "Pay with Tronify",
        paidInLabel: "Paid in TRX",
        fee: feeOptionAmounts.options["tronify-trx"],
        savings: "$3.32",
        selected: false,
        disabled: false,
        note: null,
        resources: null,
      },
      {
        id: "standard",
        label: "Regular transfer",
        paidInLabel: "Paid in TRX",
        fee: { ...feeOptionAmounts.standard, originalValue: null },
        savings: null,
        selected: true,
        disabled: false,
        note: null,
        resources: null,
      },
    ]);
  });

  it("leaves out a withdrawn offer", () => {
    const { result } = render({ offers: [usdtOffer(), trxOffer("withdrawn")] });

    expect(result.current.options.map(option => option.id)).toEqual(["tronify", "standard"]);
  });

  it("shows no fee before a quote", () => {
    const { result } = render({ feeOptionAmounts: null });

    expect(result.current.options.map(option => option.fee)).toEqual([null, null, null]);
  });

  it("stages a picked option without applying it", () => {
    const { result } = render();

    act(() => result.current.onSelect("tronify-trx"));

    expect(result.current.pendingId).toBe("tronify-trx");
    expect(byId(result.current.options, "tronify-trx")?.selected).toBe(true);
    expect(selectOption).not.toHaveBeenCalled();
  });

  it.each(["tronify", "tronify-trx"])("applies the staged %s on confirm", id => {
    const { result } = render();
    act(() => result.current.onSelect(id));

    expect(confirmIn(result)).toBe(true);
    expect(selectOption).toHaveBeenCalledWith(id);
  });

  it("applies the staged Regular option on confirm", () => {
    const { result } = render({ selectedFeeOptionId: "tronify" });
    act(() => result.current.onSelect("standard"));

    confirmIn(result);

    expect(selectOption).toHaveBeenCalledWith("standard");
  });

  it("applies nothing when confirm keeps the current option", () => {
    const { result } = render();

    expect(confirmIn(result)).toBe(true);
    expect(selectOption).not.toHaveBeenCalled();
  });

  it("starts from the current pick again after reset", () => {
    const { result } = render();
    act(() => result.current.onSelect("tronify"));

    act(() => result.current.reset());

    expect(result.current.pendingId).toBe("standard");
  });

  it("follows the current pick while nothing is staged", () => {
    const { result, rerender } = render();

    rerender({ ...baseParams, selectedFeeOptionId: "tronify-trx" });

    expect(result.current.pendingId).toBe("tronify-trx");
  });

  describe("an option that can't be picked", () => {
    it.each<[SponsoredShortfall, string, string]>([
      ["feeToken", "tronify", "Not enough USDT"],
      ["native", "tronify", "Not enough TRX for the fees"],
      ["native", "tronify-trx", "Not enough TRX for the fees"],
    ])("disables a row short of its %s (%s), says why and keeps its fee", (shortfall, id, note) => {
      const { result } = render({ shortfalls: { [id]: shortfall } });

      expect(byId(result.current.options, id)).toMatchObject({
        disabled: true,
        note,
        fee: feeOptionAmounts.options[id],
      });
      const others = result.current.options.filter(option => option.id !== id);
      expect(others.map(option => option.disabled)).toEqual([false, false]);
    });

    it("keeps Regular pickable when no sponsored option can be paid", () => {
      const { result } = render({
        selectedFeeOptionId: "tronify",
        shortfalls: { tronify: "feeToken", "tronify-trx": "native" },
      });
      act(() => result.current.onSelect("standard"));

      expect(confirmIn(result)).toBe(true);
      expect(selectOption).toHaveBeenCalledWith("standard");
    });

    it("disables an expired row, with no note", () => {
      const { result } = render({ offers: [usdtOffer(), trxOffer("expired")] });

      expect(byId(result.current.options, "tronify-trx")).toMatchObject({
        disabled: true,
        note: null,
      });
    });

    it("disables a row without a price and says why", () => {
      const { result } = render({ offers: [usdtOffer(), trxOffer("unavailable")] });

      expect(byId(result.current.options, "tronify-trx")).toMatchObject({
        disabled: true,
        note: "No price right now",
      });
      expect(byId(result.current.options, "tronify")).toMatchObject({
        disabled: false,
        note: null,
      });
    });

    it("ignores a pick of a disabled row", () => {
      const { result } = render({ offers: [usdtOffer(), trxOffer("expired")] });

      act(() => result.current.onSelect("tronify-trx"));

      expect(result.current.pendingId).toBe("standard");
    });

    it.each<[string, SponsoredOffer[]]>([
      ["withdrawn", [usdtOffer(), trxOffer("withdrawn")]],
      ["expired", [usdtOffer(), trxOffer("expired")]],
      ["without a price", [usdtOffer(), trxOffer("unavailable")]],
    ])("refuses to confirm a staged option once it is %s", (_, offers) => {
      const { result, rerender } = render();
      act(() => result.current.onSelect("tronify-trx"));

      rerender({ ...baseParams, offers });

      expect(result.current.confirmDisabled).toBe(true);
      expect(confirmIn(result)).toBe(false);
      expect(selectOption).not.toHaveBeenCalled();
    });

    it("refuses to confirm when the quote aged past its lifetime since the last render", () => {
      const { result } = render();
      act(() => result.current.onSelect("tronify-trx"));

      jest.setSystemTime(NOW + QUOTE_LIFETIME_MS);

      expect(confirmIn(result)).toBe(false);
      expect(selectOption).not.toHaveBeenCalled();
    });

    it("refuses to confirm a committed USDT pick that can no longer be paid", () => {
      const { result } = render({
        selectedFeeOptionId: "tronify",
        shortfalls: { tronify: "feeToken" },
      });

      expect(result.current.confirmDisabled).toBe(true);
      expect(confirmIn(result)).toBe(false);
    });
  });

  describe("the disclaimer ticker", () => {
    it("names the staged option's asset", () => {
      const { result } = render();

      act(() => result.current.onSelect("tronify-trx"));

      expect(result.current.disclaimerTicker).toBe("TRX");
    });

    it("keeps the staged option's asset after it is withdrawn", () => {
      const { result, rerender } = render();
      act(() => result.current.onSelect("tronify-trx"));

      rerender({ ...baseParams, offers: [usdtOffer(), trxOffer("withdrawn")] });

      expect(result.current.disclaimerTicker).toBe("TRX");
    });

    it.each([
      ["nothing is staged", undefined],
      ["Regular is staged", "standard"],
    ])("names the committed offer's asset when %s", (_, staged) => {
      const { result } = render({ selectedFeeOptionId: "tronify-trx" });

      if (staged) act(() => result.current.onSelect(staged));

      expect(result.current.disclaimerTicker).toBe("TRX");
    });

    it("names the first offer's asset on Regular", () => {
      const { result } = render();

      expect(result.current.disclaimerTicker).toBe("USDT");
    });

    it("is null with no offer left", () => {
      const { result } = render({ offers: [usdtOffer("withdrawn")] });

      expect(result.current.disclaimerTicker).toBeNull();
    });
  });
});
