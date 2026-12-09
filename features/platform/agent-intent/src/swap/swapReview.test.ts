import {
  compareSwapAmounts,
  hasInsufficientSwapBalance,
  swapFeeGasLimit,
  swapQuoteChangePercent,
} from "./swapReview";
import type { SwapQuote } from "./swapQuote";

const quote = (overrides: Partial<SwapQuote> = {}): SwapQuote => ({
  provider: "oneinch",
  providerType: "DEX",
  type: "float",
  fromAmount: "10",
  toAmount: "0.003",
  approvalRequired: false,
  ...overrides,
});

describe("compareSwapAmounts", () => {
  it.each([
    ["1643.31", "1643.310", 0],
    ["0.5", "0.49999999999999999999", 1],
    ["2", "10", -1],
  ] as const)("should compare %s with %s exactly", (a, b, expected) => {
    expect(compareSwapAmounts(a, b)).toBe(expected);
  });

  it("should not compare an amount that is not a plain decimal", () => {
    expect(compareSwapAmounts("1e3", "1000")).toBeUndefined();
  });
});

describe("swapQuoteChangePercent", () => {
  it("should give the change of the quoted amount from the proposed one, to the hundredth", () => {
    expect(swapQuoteChangePercent("1643.31", "1627.0")).toBe(-0.99);
    expect(swapQuoteChangePercent("100", "101.5")).toBe(1.5);
  });

  it("should give no change for a proposed amount of zero", () => {
    expect(swapQuoteChangePercent("0", "1")).toBeUndefined();
  });
});

describe("hasInsufficientSwapBalance", () => {
  it.each([
    ["more ETH than the balance", "ethereum", "1.5", "1.2", true],
    ["the whole ETH balance, leaving nothing for gas", "ethereum", "1.2", "1.2", true],
    ["less ETH than the balance", "ethereum", "1", "1.2", false],
    ["the whole token balance", "ethereum/erc20/usd__coin", "10", "10.00", false],
    ["more of a token than the balance", "ethereum/erc20/usd__coin", "10.01", "10", true],
  ])("should tell a swap of %s", (_, fromAsset, fromAmount, balance, expected) => {
    expect(hasInsufficientSwapBalance(fromAsset, fromAmount, balance)).toBe(expected);
  });

  it("should not block a swap whose balance is not known yet", () => {
    expect(hasInsufficientSwapBalance("ethereum", "1", undefined)).toBe(false);
  });
});

describe("swapFeeGasLimit", () => {
  it("should double a native DEX's quoted gas, or a default when it quoted none", () => {
    expect(swapFeeGasLimit(quote({ gasLimit: "195046" }))).toBe(390_092);
    expect(swapFeeGasLimit(quote())).toBe(600_000);
  });

  it("should add the craft's margin to an aggregator's quoted gas", () => {
    expect(
      swapFeeGasLimit(quote({ provider: "lifi", providerType: "CEX", gasLimit: "100000" })),
    ).toBe(130_000);
  });

  it("should give no fee for an aggregator that quoted no gas, or an unsupported DEX", () => {
    expect(swapFeeGasLimit(quote({ provider: "lifi", providerType: "CEX" }))).toBeUndefined();
    expect(swapFeeGasLimit(quote({ provider: "uniswap", gasLimit: "100000" }))).toBeUndefined();
  });
});
