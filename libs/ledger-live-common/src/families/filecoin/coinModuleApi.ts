import { createApi as createFilecoinApi } from "@ledgerhq/coin-filecoin/api";
import type { CoinModuleApi } from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";

/** Local (Alpaca) coin-module API of the filecoin family, for the generic coin framework. */
export function createLocalFilecoinApi(_currencyId: string): CoinModuleApi<any> & BridgeApi {
  return createFilecoinApi() as unknown as CoinModuleApi<any> & BridgeApi;
}
