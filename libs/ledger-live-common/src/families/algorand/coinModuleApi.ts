import { createApi as createAlgorandApi } from "@ledgerhq/coin-algorand/api";
import type { AssetInfo, CoinModuleApi } from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";

function withOwner(asset: AssetInfo, address: string): AssetInfo {
  return asset.type === "asa" ? { ...asset, assetOwner: address } : asset;
}

export function createLocalAlgorandApi(_currencyId: string): CoinModuleApi<any> & BridgeApi {
  const api = createAlgorandApi();
  return {
    ...api,
    getBalance: async (context, address, options) => {
      const balances = await api.getBalance(context, address, options);
      return balances.map(balance => ({ ...balance, asset: withOwner(balance.asset, address) }));
    },
    listOperations: async (context, address, options) => {
      const page = await api.listOperations(context, address, options);
      const items = page.items.map(item => ({ ...item, asset: withOwner(item.asset, address) }));
      return { ...page, items };
    },
  } as CoinModuleApi<any> & BridgeApi;
}
