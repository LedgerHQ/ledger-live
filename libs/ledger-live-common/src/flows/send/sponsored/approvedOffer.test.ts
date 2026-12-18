import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/index";
import { buildApprovedOffer, sameAsset, sameTransfer } from "./approvedOffer";
import { compareFeeOptions } from "./feeComparison";
import { SPONSORED_TRANSFER, TRX_FEE_ASSET } from "./fixtures/approvedOffer";
import { USDT_CONTRACT, USDT_FEE_ASSET } from "./fixtures/usdt";
import { QUOTE_LIFETIME_MS, type SponsoredOffer } from "./useSponsoredFeeQuote";

const NOW = 1_000_000;
const USD = getFiatCurrencyByTicker("USD");
const TRX_UNIT = getCryptoCurrencyById("tron").units[0];

const trxOffer: SponsoredOffer = {
  id: "tronify-trx",
  feeAsset: TRX_FEE_ASSET,
  quote: {
    feeAsset: TRX_FEE_ASSET,
    value: 2_000_000n,
    originalValue: 20_000_000n,
    networkFees: { rentPayment: 268_000n, transfer: 132_000n },
    topUp: { total: 900_000n, forPayment: 300_000n },
  },
  quotedAt: NOW,
  state: "live",
  feeTokenAccount: null,
};

const comparisonOf = (offer: SponsoredOffer) =>
  compareFeeOptions({
    options: [{ id: offer.id, quote: offer.quote, live: offer.state === "live", affordable: true }],
    nativeUnit: TRX_UNIT,
    fiatUnit: USD.units[0],
    valueInFiat: (_asset, amount) => new BigNumber(amount.toString()).times(25e-6),
  });

const build = (offer: SponsoredOffer | null, now = NOW) =>
  buildApprovedOffer(
    {
      offer,
      intent: { ...SPONSORED_TRANSFER, type: "send" } as typeof SPONSORED_TRANSFER,
      comparison: offer ? comparisonOf(offer) : null,
      fiatCurrency: USD,
    },
    now,
  );

describe("buildApprovedOffer", () => {
  it("freezes the live offer, its transfer and the comparison Review shows", () => {
    expect(build(trxOffer)).toEqual({
      feeOptionId: "tronify-trx",
      asset: TRX_FEE_ASSET,
      rent: 2_000_000n,
      networkFees: { rentPayment: 268_000n, transfer: 132_000n },
      topUp: { total: 900_000n, forPayment: 300_000n },
      transfer: SPONSORED_TRANSFER,
      comparison: {
        fiatCurrency: USD,
        comparedIn: "fiat",
        regularFee: 20_000_000n,
        regularFeeFiat: new BigNumber(500),
        rent: 2_000_000n,
        rentFiat: new BigNumber(50),
        networkFees: 400_000n,
        networkFeesFiat: new BigNumber(10),
      },
    });
  });

  it.each<[string, SponsoredOffer | null, number]>([
    ["no committed offer", null, NOW],
    ["a quote still loading", { ...trxOffer, state: "loading", quote: null }, NOW],
    ["an expired quote", { ...trxOffer, state: "expired" }, NOW],
    ["a quote past its lifetime", trxOffer, NOW + QUOTE_LIFETIME_MS],
  ])("approves nothing for %s", (_label, offer, now) => {
    expect(build(offer, now)).toBeNull();
  });
});

describe("sameAsset", () => {
  it.each<[string, AssetInfo, AssetInfo, boolean]>([
    ["the same token", USDT_FEE_ASSET, { type: "trc20", assetReference: USDT_CONTRACT }, true],
    ["two native assets", TRX_FEE_ASSET, { type: "native" }, true],
    ["a token and the native asset", USDT_FEE_ASSET, TRX_FEE_ASSET, false],
    ["two contracts", USDT_FEE_ASSET, { ...USDT_FEE_ASSET, assetReference: "TOther" }, false],
  ])("compares %s by type and reference", (_label, a, b, expected) => {
    expect(sameAsset(a, b)).toBe(expected);
  });
});

describe("sameTransfer", () => {
  it.each([
    ["sender", { sender: "TOther" }],
    ["recipient", { recipient: "TOther" }],
    ["amount", { amount: 2n }],
    ["asset", { asset: { type: "native" } }],
  ])("tells transfers apart by their %s", (_label, change) => {
    expect(sameTransfer(SPONSORED_TRANSFER, { ...SPONSORED_TRANSFER, ...change })).toBe(false);
  });

  it("matches the same transfer", () => {
    expect(sameTransfer(SPONSORED_TRANSFER, { ...SPONSORED_TRANSFER })).toBe(true);
  });
});
