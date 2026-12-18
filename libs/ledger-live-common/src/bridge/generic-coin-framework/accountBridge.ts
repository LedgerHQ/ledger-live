import type { AccountBridge } from "@ledgerhq/types-live";
import { makeSync } from "../jsHelpers";
import { genericGetAccountShape } from "./getAccountShape";
import {
  getSerializedAddressParameters,
  makeAccountBridgeReceive,
  updateTransaction,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import getAddressWrapper from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import { getBridgeApi } from "./bridge";
import { getSigner } from "./signer";
import { genericPrepareTransaction } from "./prepareTransaction";
import { genericGetTransactionStatus } from "./getTransactionStatus";
import { genericEstimateMaxSpendable } from "./estimateMaxSpendable";
import { createTransaction } from "./createTransaction";
import { genericBroadcast } from "./broadcast";
import { genericSignOperation } from "./signOperation";
import { genericSignRawOperation } from "./signRawOperation";
import { postSync } from "./postSync";
import { genericAccountBalances } from "./utils";
import { genericValidateAddress } from "./validateAddress";
import { getAccountRawAssignHooks } from "./accountRawAssign";
import type { GenericTransaction, CoinFrameworkSigner } from "./types";
import { isUtxoAccount } from "./account-module/host";
import { accountModuleGetAccountShape } from "./account-module/getAccountShape";
import { routeByAccount, routeByFirstAccount, usesAccountModule } from "./account-module/route";
import * as viaModule from "./account-module/bridge";

export async function getCoinFrameworkAccountBridge(
  network: string,
  kind: string,
  customSigner?: CoinFrameworkSigner,
): Promise<AccountBridge<GenericTransaction>> {
  const signer = customSigner ?? (await getSigner(network));
  const {
    assignFromAccountRaw,
    assignToAccountRaw,
    assignFromTokenAccountRaw,
    assignToTokenAccountRaw,
    fromOperationExtraRaw,
    toOperationExtraRaw,
  } = await getAccountRawAssignHooks(network);
  return {
    sync: makeSync({
      getAccountShape: (info, syncConfig) =>
        isUtxoAccount(info.currency, info.initialAccount?.xpub)
          ? accountModuleGetAccountShape(network, kind)(info, syncConfig)
          : usesAccountModule(info.currency)
            ? viaModule.genericGetAccountShape(network, kind)(info, syncConfig)
            : genericGetAccountShape(network, kind)(info, syncConfig),
      postSync,
      getAccountBalances: genericAccountBalances,
      // Defaults to `false`: the shape already returns the merged list. Left on, the outer
      // `mergeOps(stored, shape.operations)` re-adds every operation the store bound just dropped,
      // undoing it, and resurrects the history a from-scratch resync deliberately discarded. A
      // family that opts back in gives up the store bound.
      shouldMergeOps: async account => {
        const bridgeApi = await getBridgeApi(account.currency, network);
        return bridgeApi.shouldMergeOps ?? false;
      },
    }),
    receive: makeAccountBridgeReceive(getAddressWrapper(signer.getAddress), {
      getAddressLookup: async currency => {
        const bridgeApi = await getBridgeApi(currency, network);
        return bridgeApi.addressLookup;
      },
    }),
    createTransaction: createTransaction,
    updateTransaction: updateTransaction<GenericTransaction>,
    prepareTransaction: routeByFirstAccount(
      genericPrepareTransaction(network, kind),
      viaModule.genericPrepareTransaction(network, kind),
    ),
    getTransactionStatus: routeByFirstAccount(
      genericGetTransactionStatus(network, kind),
      viaModule.genericGetTransactionStatus(network, kind),
    ),
    estimateMaxSpendable: routeByAccount(
      genericEstimateMaxSpendable(network, kind),
      viaModule.genericEstimateMaxSpendable(network, kind),
    ),
    broadcast: routeByAccount(
      genericBroadcast(network, kind),
      viaModule.genericBroadcast(network, kind),
    ),
    signOperation: routeByAccount(
      genericSignOperation(network, kind)(signer.context),
      viaModule.genericSignOperation(network, kind)(signer.context),
    ),
    signRawOperation: genericSignRawOperation(network, kind)(signer.context),
    assignFromAccountRaw,
    assignToAccountRaw,
    assignFromTokenAccountRaw,
    assignToTokenAccountRaw,
    fromOperationExtraRaw,
    toOperationExtraRaw,
    getSerializedAddressParameters, // NOTE: check whether it should be exposed by coin-module's api instead?
    validateAddress: genericValidateAddress(network, kind),
  } satisfies Partial<AccountBridge<GenericTransaction>>;
}
