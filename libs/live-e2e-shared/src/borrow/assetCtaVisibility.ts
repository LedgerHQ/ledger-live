import { Currency } from "../enum/Currency";

const collateral = Currency.ETH_WETH;
const loan = Currency.ETH_USDT;
const unfundedCollateral = Currency.ETH_WBTC;

export const borrowAssetCtaVisibilityCases = [
  {
    name: "shows the collateral CTA for a funded eligible asset",
    currency: collateral,
    amount: 2,
    ctaTitle: "Borrow stablecoins",
    enabled: true,
  },
  {
    name: "shows the loan currency CTA for a funded configured asset",
    currency: loan,
    amount: 57,
    ctaTitle: "Borrow USDT",
    enabled: true,
  },
  {
    name: "omits the CTA for a funded asset outside the configured markets",
    currency: Currency.ETH,
    amount: 3,
    ctaTitle: null,
    enabled: true,
  },
  {
    name: "omits the CTA for an eligible asset with no holdings",
    currency: unfundedCollateral,
    amount: null,
    ctaTitle: null,
    enabled: true,
  },
  {
    name: "omits the collateral CTA when the Borrow flag is off",
    currency: collateral,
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
      markets: { [loan.id]: [collateral.id, unfundedCollateral.id] },
    },
  },
});
