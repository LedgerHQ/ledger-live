import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { normalizeBorrowMarkets } from "./borrowMarkets.internals";

const WBTC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/wrapped_bitcoin");
const USDC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin");
const USDT = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd_tether__erc20_");
const SUI_USDC = CryptoOrTokenCurrencyIdSchema.parse("sui/coin/0x2::usdc::USDC");

describe("normalizeBorrowMarkets", () => {
  it.each([undefined, null, "markets", [], 3])("returns no market when the value is %p", raw => {
    expect(normalizeBorrowMarkets(raw)).toEqual(new Map());
  });

  it("drops collateral entries that are not non-empty strings", () => {
    expect(normalizeBorrowMarkets({ [USDC]: [WBTC, 3, "", null] })).toEqual(
      new Map([[USDC, [WBTC]]]),
    );
  });

  it("drops loan currencies without a collateral list", () => {
    expect(normalizeBorrowMarkets({ [USDC]: [], [USDT]: WBTC })).toEqual(new Map());
  });

  it("drops an empty loan currency id", () => {
    expect(normalizeBorrowMarkets({ "": [WBTC], [USDC]: [WBTC] })).toEqual(
      new Map([[USDC, [WBTC]]]),
    );
  });

  it("keeps the flag order of the loan currencies", () => {
    expect([...normalizeBorrowMarkets({ [USDT]: [WBTC], [USDC]: [WBTC] }).keys()]).toEqual([
      USDT,
      USDC,
    ]);
  });

  it("keeps a currency id with colons", () => {
    expect(normalizeBorrowMarkets({ [USDC]: [SUI_USDC] })).toEqual(new Map([[USDC, [SUI_USDC]]]));
  });
});
