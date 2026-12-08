import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { resolveBorrowAssetTarget } from "./borrowMarkets";

const WBTC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/wrapped_bitcoin");
const CBBTC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/coinbase_wrapped_btc");
const USDC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin");
const USDT = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd_tether__erc20_");

describe("resolveBorrowAssetTarget", () => {
  const markets = { [USDC]: [WBTC] };

  it("returns undefined when no currency is funded", () => {
    expect(resolveBorrowAssetTarget({ markets, fundedCurrencyIds: new Set() })).toBeUndefined();
  });

  it("targets a funded collateral", () => {
    expect(resolveBorrowAssetTarget({ markets, fundedCurrencyIds: new Set([WBTC]) })).toEqual({
      role: "collateral",
      currencyId: WBTC,
    });
  });

  it("targets a funded loan currency", () => {
    expect(resolveBorrowAssetTarget({ markets, fundedCurrencyIds: new Set([USDC]) })).toEqual({
      role: "loan",
      currencyId: USDC,
    });
  });

  it("prefers a funded collateral over a funded loan currency", () => {
    expect(resolveBorrowAssetTarget({ markets, fundedCurrencyIds: new Set([USDC, WBTC]) })).toEqual(
      { role: "collateral", currencyId: WBTC },
    );
  });

  it("targets a currency that is both a loan and a collateral as collateral", () => {
    expect(
      resolveBorrowAssetTarget({
        markets: { [USDC]: [USDT], [USDT]: [WBTC] },
        fundedCurrencyIds: new Set([USDT]),
      }),
    ).toEqual({ role: "collateral", currencyId: USDT });
  });

  it("returns undefined for a loan currency whose collateral list is empty", () => {
    expect(
      resolveBorrowAssetTarget({ markets: { [USDC]: [] }, fundedCurrencyIds: new Set([USDC]) }),
    ).toBeUndefined();
  });

  it("picks the first funded collateral in flag order", () => {
    expect(
      resolveBorrowAssetTarget({
        markets: { [USDC]: [CBBTC, WBTC] },
        fundedCurrencyIds: new Set([WBTC, CBBTC]),
      }),
    ).toEqual({ role: "collateral", currencyId: CBBTC });
  });

  it("picks the first funded loan currency in flag order", () => {
    expect(
      resolveBorrowAssetTarget({
        markets: { [USDC]: [WBTC], [USDT]: [WBTC] },
        fundedCurrencyIds: new Set([USDT, USDC]),
      }),
    ).toEqual({ role: "loan", currencyId: USDC });
  });

  it("returns undefined when the markets value is malformed", () => {
    expect(
      resolveBorrowAssetTarget({ markets: "markets", fundedCurrencyIds: new Set([USDC]) }),
    ).toBeUndefined();
  });
});
