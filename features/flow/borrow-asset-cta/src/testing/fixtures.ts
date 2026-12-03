import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import type { PartialFeatures } from "@shared/feature-flags";

export const WBTC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/wrapped_bitcoin");
export const ETH_USDT = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd_tether__erc20_");
export const ARB_USDT = CryptoOrTokenCurrencyIdSchema.parse("arbitrum/erc20/tether_usd");
export const USDC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin");

export function borrowFlags({ liveApp = true, markets = true } = {}): PartialFeatures {
  return {
    ptxBorrowLiveApp: { enabled: liveApp, params: { manifest_id: "borrow" } },
    borrowMarkets: {
      enabled: markets,
      params: { markets: { [ETH_USDT]: [WBTC], [USDC]: [WBTC] } },
    },
  };
}
