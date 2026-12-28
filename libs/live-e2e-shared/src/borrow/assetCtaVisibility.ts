import { BORROW_ASSET_CTA_COLLATERAL, BORROW_ASSET_CTA_LOAN } from "./assetCtaAccounts";

const unfundedCollateral = "ethereum/erc20/wrapped_bitcoin";

export const borrowAssetCtaVisibilityCases = [
  {
    name: "shows the collateral CTA for a funded eligible asset",
    assetId: BORROW_ASSET_CTA_COLLATERAL,
    ticker: "WETH",
    amount: 2,
    ctaTitle: "Borrow stablecoins",
    enabled: true,
  },
  {
    name: "shows the loan currency CTA for a funded configured asset",
    assetId: BORROW_ASSET_CTA_LOAN,
    ticker: "USDT",
    amount: 57,
    ctaTitle: "Borrow USDT",
    enabled: true,
  },
  {
    name: "omits the CTA for a funded asset outside the configured markets",
    assetId: "ethereum",
    ticker: "ETH",
    amount: 3,
    ctaTitle: null,
    enabled: true,
  },
  {
    name: "omits the CTA for an eligible asset with no holdings",
    assetId: unfundedCollateral,
    ticker: "WBTC",
    amount: null,
    ctaTitle: null,
    enabled: true,
  },
  {
    name: "omits the collateral CTA when the Borrow flag is off",
    assetId: BORROW_ASSET_CTA_COLLATERAL,
    ticker: "WETH",
    amount: 2,
    ctaTitle: null,
    enabled: false,
  },
] as const;

export const borrowAssetCtaVisibilityFlags = (enabled: boolean) => ({
  ptxBorrowLiveApp: { enabled, params: { manifest_id: "borrow" } },
  borrowMarkets: {
    enabled: true,
    params: {
      markets: { [BORROW_ASSET_CTA_LOAN]: [BORROW_ASSET_CTA_COLLATERAL, unfundedCollateral] },
    },
  },
});
