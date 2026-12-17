import { AccountBridge } from "@ledgerhq/types-live";
import { patchOperationWithHash } from "@ledgerhq/ledger-wallet-framework/operation";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import { bindAccountModule, takeCrafted } from "./account-module/host";
import { getBridgeApi } from "./bridge";
import { GenericTransaction } from "./types";

export const genericBroadcast: (
  network: string,
  kind: string,
) => AccountBridge<GenericTransaction>["broadcast"] =
  (network, kind) =>
  async ({ signedOperation: { signature, operation }, account, broadcastConfig }) => {
    const bridgeApi = await getBridgeApi(account.currency, network);
    if (bridgeApi.validateTransaction) {
      const validation = await bridgeApi.validateTransaction(signature);
      if (validation.error !== undefined) {
        throw validation.error;
      }
    }
    const crafted = takeCrafted(signature);
    if (!crafted) {
      const coinModuleApi = await getCoinModuleApi(account.currency.id, kind);
      const hash = await coinModuleApi.broadcast(buildContext(account.currency.id), signature, {
        broadcastConfig,
      });
      return patchOperationWithHash(operation, hash);
    }
    const bound = await bindAccountModule(account, kind, bridgeApi);
    const broadcasted = await bound.module.broadcast(
      bound.context,
      bound.data,
      signature,
      crafted,
      {
        broadcastConfig,
      },
    );
    return patchOperationWithHash(operation, broadcasted.hash);
  };
