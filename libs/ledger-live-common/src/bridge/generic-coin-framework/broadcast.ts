import { AccountBridge } from "@ledgerhq/types-live";
import { patchOperationWithHash } from "@ledgerhq/ledger-wallet-framework/operation";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import { decodeCrafted } from "@features/platform-coin-modules";
import { bindAccountModule } from "./account-module/host";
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
    // A transaction the account module crafted is broadcast by it.
    if (rawData?.accountModule !== undefined) {
      const crafted = decodeCrafted(rawData.accountModule);
      const bound = await bindAccountModule(account, kind, bridgeApi);
      const broadcasted = await bound.locked(() =>
        bound.module.broadcast(bound.context, bound.data, signature, crafted, { broadcastConfig }),
      );
      return patchOperationWithHash(operation, broadcasted.hash);
    }
    const coinModuleApi = await getCoinModuleApi(account.currency.id, kind);
    const context = buildContext(account.currency.id);
    const hash = await coinModuleApi.broadcast(context, signature, { broadcastConfig });

    return patchOperationWithHash(operation, hash);
  };
