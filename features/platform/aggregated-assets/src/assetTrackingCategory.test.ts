import { getAssetTrackingCategory } from "./assetTrackingCategory";

const stablecoinTickers = new Set(["USDC", "USDT"]);
const stockAssetIds = new Set(["ethereum/erc20/aaplx"]);

describe("getAssetTrackingCategory", () => {
  it("returns stocks when a ledger id is a stock asset id", () => {
    expect(
      getAssetTrackingCategory(
        { ticker: "AAPLx", ledgerIds: ["ethereum/erc20/aaplx"] },
        stablecoinTickers,
        stockAssetIds,
      ),
    ).toBe("stocks");
  });

  it("returns stable when the ticker is a stablecoin ticker, ignoring case", () => {
    expect(
      getAssetTrackingCategory({ ticker: "usdc", ledgerIds: [] }, stablecoinTickers, stockAssetIds),
    ).toBe("stable");
  });

  it("returns crypto otherwise", () => {
    expect(getAssetTrackingCategory({ ticker: "BTC" }, stablecoinTickers, stockAssetIds)).toBe(
      "crypto",
    );
  });
});
