import {
  findPerpsAssetByCurrencyId,
  getGlobalSearchPerpsAssets,
  PERPS_ASSETS,
} from "./perpsAssets";

describe("perpsAssets", () => {
  it("should list the six assets by DADA currency id with their max leverage", () => {
    expect(PERPS_ASSETS.map(({ id, maxLeverage }) => [id, maxLeverage])).toEqual([
      ["bitcoin", 40],
      ["ethereum", 25],
      ["solana", 20],
      ["ripple", 20],
      ["zcash", 10],
      ["hyperevm", 10],
    ]);
  });

  it.each(["bitcoin", "ethereum", "solana", "ripple", "zcash", "hyperevm"])(
    "should find the asset of currency id %s",
    currencyId => {
      expect(findPerpsAssetByCurrencyId(currencyId)?.id).toBe(currencyId);
    },
  );

  it.each([undefined, "", "BTC", "dogecoin", "ethereum/erc20/hype"])(
    "should find no asset for currency id %p",
    currencyId => {
      expect(findPerpsAssetByCurrencyId(currencyId)).toBeUndefined();
    },
  );

  it("should show only BTC and ETH in the global search", () => {
    expect(getGlobalSearchPerpsAssets().map(asset => asset.id)).toEqual(["bitcoin", "ethereum"]);
  });
});
