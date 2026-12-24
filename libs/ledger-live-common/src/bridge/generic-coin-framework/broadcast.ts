import { AccountBridge } from "@ledgerhq/types-live";
import { patchOperationWithHash } from "@ledgerhq/ledger-wallet-framework/operation";
import { fromCraftedRaw } from "./account-module/crafted";
import { withModuleReference } from "./account-module/operations";
import { bindAccountModule } from "./account-module/send";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import { getBridgeApi } from "./bridge";
import { GenericTransaction } from "./types";

export const genericBroadcast: (
  network: string,
  kind: string,
) => AccountBridge<GenericTransaction>["broadcast"] =
  (network, kind) =>
  async ({ signedOperation: { signature, operation, rawData }, account, broadcastConfig }) => {
    const bridgeApi = await getBridgeApi(account.currency, network);
    if (bridgeApi.validateTransaction) {
      const validation = await bridgeApi.validateTransaction(signature);
      if (validation.error !== undefined) {
        throw validation.error;
      }
    }
    // Whatever the list says now: the module that crafted the transaction broadcasts it.
    if (rawData?.accountModule !== undefined) {
      const { module, context, data } = await bindAccountModule(account, kind, bridgeApi);
      const crafted = fromCraftedRaw(rawData.accountModule);
      const sent = await module.broadcast(context, data, signature, crafted, { broadcastConfig });
      return withModuleReference(
        patchOperationWithHash(operation, sent.hash),
        sent,
        data.descriptor.key,
      );
    }
    const coinModuleApi = await getCoinModuleApi(account.currency.id, kind);
    const context = buildContext(account.currency.id);
    const hash = await coinModuleApi.broadcast(context, signature, { broadcastConfig });

    return patchOperationWithHash(operation, hash);
  };
