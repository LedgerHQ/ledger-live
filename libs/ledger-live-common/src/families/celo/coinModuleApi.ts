import { createApi as createCeloApi } from "@ledgerhq/coin-celo/api/index";
import type { CoinModuleApi } from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";

/**
 * Local api for the generic coin framework.
 *
 * The framework passes each method a context that resolves the Celo coin config.
 *
 * NOTE: this is currently inert — Celo is NOT enabled in
 * `genericCoinFrameworkFamilies.json`, so nothing invokes this yet. It exists so
 * the api is framework-ready; enabling it requires rewriting the LLD/LLM Celo
 * staking UI (which reads `account.celoResources`, not the generic staking shape).
 */
export function createLocalCeloApi(_currencyId: string): CoinModuleApi<any> & BridgeApi {
  // coin-celo's createApi is typed with concrete <MemoNotSupported, BufferTxData>
  // params, so widen via `unknown` to the framework's `CoinModuleApi<any>`.
  return createCeloApi() as unknown as CoinModuleApi<any> & BridgeApi;
}
