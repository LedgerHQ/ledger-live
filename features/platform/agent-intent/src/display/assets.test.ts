import { assetTicker, nativeAsset } from "./assets";

describe("assetTicker", () => {
  it.each([
    ["ethereum", "ETH"],
    ["ethereum/native", "ETH"],
    ["solana", "SOL"],
    ["ethereum/erc20/usd__coin", "USDC"],
    ["ethereum/erc20/some_token", "SOME_TOKEN"],
    ["unknownchain", "UNKNOWNCHAIN"],
  ])("should name %s as %s", (assetId, ticker) => {
    expect(assetTicker(assetId)).toBe(ticker);
  });
});

describe("nativeAsset", () => {
  it("should use 9 decimals for Solana networks", () => {
    expect(nativeAsset("solana-devnet")).toEqual({ ticker: "SOL", decimals: 9 });
  });

  it("should use 18 decimals for an EVM network", () => {
    expect(nativeAsset("ethereum")).toEqual({ ticker: "ETH", decimals: 18 });
  });
});
