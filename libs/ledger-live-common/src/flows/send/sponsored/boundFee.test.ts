import BigNumber from "bignumber.js";
import type { ApprovedSponsoredOffer } from "./types";
import { formatBoundFee, formatBoundSavings } from "./boundFee";
import { TRX_APPROVED_OFFER, TRX_FEE_ASSET, USDT_APPROVED_OFFER } from "./fixtures/approvedOffer";
import { USDT_FEE_ASSET, USDT_RENT_PAYMENT } from "./fixtures/usdt";

const TRX_UNIT = TRX_FEE_ASSET.unit!;
const TRX_RENT_PAYMENT = { asset: TRX_FEE_ASSET, amount: 2_000_000n };

const withComparison = (
  offer: ApprovedSponsoredOffer,
  comparison: Partial<ApprovedSponsoredOffer["comparison"]>,
): ApprovedSponsoredOffer => ({ ...offer, comparison: { ...offer.comparison, ...comparison } });

const format = (offer: ApprovedSponsoredOffer, paid = USDT_RENT_PAYMENT) => {
  const { value, secondaryValue } = formatBoundFee(offer, paid, TRX_UNIT, "en");
  const plain = (text: string | null) => text?.replaceAll("\u00a0", " ") ?? null;
  return [plain(value), plain(secondaryValue)];
};

describe("formatBoundFee", () => {
  it("adds the TRX both transactions burn to a rent paid in TRX", () => {
    expect(format(TRX_APPROVED_OFFER, TRX_RENT_PAYMENT)).toEqual(["$0.60", "2.4 TRX"]);
  });

  it("shows only the rent in USDT when no TRX is burned", () => {
    expect(format(USDT_APPROVED_OFFER)).toEqual(["$3.20", "3.2 USDT"]);
  });

  it("adds the TRX still burned next to a rent paid in USDT", () => {
    const offer = withComparison(USDT_APPROVED_OFFER, {
      networkFees: 268_000n,
      networkFeesFiat: new BigNumber(7),
    });

    expect(format(offer)).toEqual(["$3.27", "3.2 USDT + 0.268 TRX"]);
  });

  it("shows two amounts when one of them has no price", () => {
    const offer = withComparison(USDT_APPROVED_OFFER, {
      networkFees: 268_000n,
      networkFeesFiat: null,
    });

    expect(format(offer)).toEqual(["3.2 USDT + 0.268 TRX", null]);
  });

  it("prices the rent as ordered, not as quoted", () => {
    expect(format(USDT_APPROVED_OFFER, { asset: USDT_FEE_ASSET, amount: 1_600_000n })).toEqual([
      "$1.60",
      "1.6 USDT",
    ]);
  });
});

describe("formatBoundSavings", () => {
  const { rent } = USDT_APPROVED_OFFER;
  const offer = withComparison(USDT_APPROVED_OFFER, {
    comparedIn: "fiat",
    regularFeeFiat: new BigNumber(412),
    rentFiat: new BigNumber(320),
    networkFeesFiat: new BigNumber(0),
  });
  const savingsAt = (amount: bigint, from = offer) =>
    formatBoundSavings(from, { asset: USDT_FEE_ASSET, amount }, "en");

  it("matches the quote while the price holds, then follows an accepted rise", () => {
    expect(savingsAt(rent)).toBe("$0.92");
    expect(savingsAt((rent * 5n) / 4n)).toBe("$0.12");
  });

  it("claims no saving once the price passes Regular", () => {
    expect(savingsAt(rent * 2n)).toBeNull();
  });

  it("claims no saving that was never compared in fiat", () => {
    expect(savingsAt(rent, withComparison(offer, { comparedIn: "native" }))).toBeNull();
  });
});
