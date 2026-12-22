import { AccountBridge } from "@ledgerhq/types-live";
import { patchOperationWithHash } from "@ledgerhq/ledger-wallet-framework/operation";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import { decodeCrafted } from "@features/platform-coin-modules";
import { bindAccountModule } from "./account-module/host";
import { moduleInputsOf, moduleOperationRef } from "./account-module/legacyHistory";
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
      const sent = patchOperationWithHash(operation, broadcasted.hash);
      // The pending row keeps the module's optimistic operation for the syncs that follow.
      const optimistic = bound.data
        .changes()
        .upserted.find(op => op.optimistic && op.hash === broadcasted.hash);
      if (!optimistic) return sent;
      const address = bound.data.descriptor.key;
      const inputs = moduleInputsOf(optimistic);
      return {
        ...sent,
        extra: {
          ...(sent.extra as Record<string, unknown>),
          ...(inputs ? { inputs } : {}),
          accountModule: moduleOperationRef(optimistic, address, sent.type),
        },
      };
    }
    const coinModuleApi = await getCoinModuleApi(account.currency.id, kind);
    const context = buildContext(account.currency.id);
    const hash = await coinModuleApi.broadcast(context, signature, { broadcastConfig });

    return patchOperationWithHash(operation, hash);
  };
