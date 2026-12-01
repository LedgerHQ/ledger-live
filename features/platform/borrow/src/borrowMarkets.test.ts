import {
  getBorrowAssetRole,
  normalizeBorrowMarkets,
  resolveBorrowAssetTarget,
} from "./borrowMarkets";

const WBTC = "ethereum/erc20/wrapped_bitcoin";
const CBBTC = "ethereum/erc20/coinbase_wrapped_btc";
const USDC = "ethereum/erc20/usd__coin";
const USDT = "ethereum/erc20/usd_tether__erc20_";

describe("normalizeBorrowMarkets", () => {
  it.each([undefined, null, "markets", [], 3])("returns no market when the value is %p", raw => {
    expect(normalizeBorrowMarkets(raw)).toEqual({});
  });

  it("drops collateral entries that are not non-empty strings", () => {
    expect(normalizeBorrowMarkets({ [USDC]: [WBTC, 3, "", null] })).toEqual({ [USDC]: [WBTC] });
  });

  it("drops loan currencies without a collateral list", () => {
    expect(normalizeBorrowMarkets({ [USDC]: [], [USDT]: WBTC })).toEqual({});
  });
});

describe("getBorrowAssetRole", () => {
  const markets = { [USDC]: [WBTC] };

  it("returns collateral for a currency listed as collateral", () => {
    expect(getBorrowAssetRole(markets, WBTC)).toBe("collateral");
  });

  it("returns loan for a currency that is a market key", () => {
    expect(getBorrowAssetRole(markets, USDC)).toBe("loan");
  });

  it("returns undefined for a currency outside the markets", () => {
    expect(getBorrowAssetRole(markets, "ethereum")).toBeUndefined();
  });

  it("prefers collateral when a currency is both a loan and a collateral", () => {
    expect(getBorrowAssetRole({ [USDC]: [USDT], [USDT]: [WBTC] }, USDT)).toBe("collateral");
  });

  it("returns undefined for a loan currency whose collateral list is empty", () => {
    expect(getBorrowAssetRole(normalizeBorrowMarkets({ [USDC]: [] }), USDC)).toBeUndefined();
  });
});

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
