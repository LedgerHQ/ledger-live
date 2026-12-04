import { assetTicker, nativeAsset } from "./assets";

describe("assetTicker", () => {
  it.each([
    ["ethereum", "ETH"],
    ["ethereum/native", "ETH"],
    ["ethereum_sepolia", "ETH"],
    ["arc_testnet", "USDC"],
    ["solana", "SOL"],
    ["ethereum/erc20/usd__coin", "USDC"],
    ["ethereum/erc20/some_token", "SOME_TOKEN"],
    ["unknownchain", "UNKNOWNCHAIN"],
    ["constructor", "CONSTRUCTOR"],
  ])("should name %s as %s", (assetId, ticker) => {
    expect(assetTicker(assetId)).toBe(ticker);
  });
});

describe("nativeAsset", () => {
  it("should use 9 decimals for Solana networks", () => {
    expect(nativeAsset("solana_devnet")).toEqual({ ticker: "SOL", decimals: 9 });
  });

  it.each([
    ["ethereum", "ETH"],
    ["ethereum_sepolia", "ETH"],
    ["arc_testnet", "USDC"],
  ])("should use 18 decimals for the EVM network %s", (network, ticker) => {
    expect(nativeAsset(network)).toEqual({ ticker, decimals: 18 });
  });
});
