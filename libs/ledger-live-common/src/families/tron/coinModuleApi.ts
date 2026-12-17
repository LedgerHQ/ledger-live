import {
  createApi as createTronApi,
  createSponsoredSendApi as createTronSponsoredApi,
  type EnergyRentSignedTransaction,
  type EnergyRentUnsignedTransaction,
} from "@ledgerhq/coin-tron/api/index";
import type { TronCoinConfig } from "@ledgerhq/coin-tron/config";
import type { CoinModuleApi } from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { SponsoredCoinApi } from "../../bridge/generic-coin-framework/sponsored";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";
import type { CheckedTronSponsoredSeam, TronIntent, TronRentRequest } from "./sponsoredContract";

/**
 * Cast to `CoinModuleApi<any, any>` to match the heterogeneous `coinModuleLoaders` registry
 * (`loadLocalApi`). coin-tron's real signature is `CoinModuleApi<TronCoinConfig, TronMemo, TronTxData>`;
 * the precision is enforced inside the coin module, and the `TronTxData` payload reaches it through
 * `bridge/api.ts:buildIntentData`. Config is resolved from the Context bound in `getCoinModuleApi`, so
 * `createApi()` takes none. The cast goes through `unknown` because the registry type drops the
 * `TxData` generic that only Tron carries, so the two do not structurally overlap.
 */
export function createLocalTronApi(_currencyId: string): CoinModuleApi<any, any> & BridgeApi {
  return createTronApi() as unknown as CoinModuleApi<any, any> & BridgeApi;
}

/** Narrows what live-common keeps opaque back to the types coin-tron produced it as. */
export function createLocalTronSponsoredApi(currencyId: string): SponsoredCoinApi {
  const tron: CheckedTronSponsoredSeam = createTronSponsoredApi(
    buildContext<TronCoinConfig>(currencyId),
  );
  return {
    ...tron,
    listFeeOptions: intent => tron.listFeeOptions(intent as TronIntent),
    estimateSponsoredFeeQuote: (intent, feeOptionId) =>
      tron.estimateSponsoredFeeQuote(intent as TronIntent, feeOptionId),
    buildEnergyRentRequest: (intent, approvedFee, feeOptionId, approvedTopUp) =>
      tron.buildEnergyRentRequest(intent as TronIntent, approvedFee, feeOptionId, approvedTopUp),
    craftEnergyRentTransaction: (request, feeOptionId) =>
      tron.craftEnergyRentTransaction(request as TronRentRequest, feeOptionId),
    submitEnergyRentPayment: ({ orderId, signedTransaction }) =>
      tron.submitEnergyRentPayment({
        orderId,
        signedTransaction: signedTransaction as EnergyRentSignedTransaction,
      }),
    getEnergyRentSignaturePayload: transaction =>
      tron.getEnergyRentSignaturePayload(transaction as EnergyRentUnsignedTransaction),
    buildSignedEnergyRentTransaction: (transaction, deviceSignature) =>
      tron.buildSignedEnergyRentTransaction(
        transaction as EnergyRentUnsignedTransaction,
        deviceSignature,
      ),
    rentPayment: ({ orderId, transaction, payCoinCode, payCoinAmt }, feeOptionId) =>
      tron.rentPayment(
        {
          orderId,
          transaction: transaction as EnergyRentUnsignedTransaction,
          payCoinCode,
          payCoinAmt,
        },
        feeOptionId,
      ),
  };
}
