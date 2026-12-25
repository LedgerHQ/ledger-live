import { createApi as createPolkadotApi } from "@ledgerhq/coin-polkadot/api";
import type { CoinModuleApi } from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";

export function createLocalPolkadotApi(currencyId: string): CoinModuleApi<any, any> & BridgeApi {
  return createPolkadotApi(currencyId) as unknown as CoinModuleApi<any, any> & BridgeApi;
}
