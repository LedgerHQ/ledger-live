import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import { getEnv } from "@shared/env";
import { getSignatureRequestGroupId } from "@features/platform-wallet-api-signature-cancel";
import { signRawTransactionLogic } from "../logic/signRawTransaction";
import { broadcastTransactionLogic } from "../logic/broadcastTransaction";
import { getAccountBridge } from "../../bridge";
import { getMainAccount } from "../../account";
import type { HandlerDeps } from "./types";
import { promisifyUiHandler } from "./promisifyUiHandler";

export function createTransactionSignRawHandler(
  getDeps: () => Pick<
    HandlerDeps,
    | "uiTxSignRaw"
    | "uiTxBroadcast"
    | "bridgeSession"
    | "manifest"
    | "accounts"
    | "tracking"
    | "config"
  >,
): WalletHandlers["transaction.signRaw"] {
  return async ({ accountId, transaction, broadcast, options, meta }) => {
    const { uiTxSignRaw, uiTxBroadcast, bridgeSession, manifest, accounts, tracking, config } =
      getDeps();
    if (!uiTxSignRaw) {
      throw new Error("transaction.signRaw UI handler not configured");
    }

    let family: string | undefined;
    const signedOperation = await signRawTransactionLogic(
      { manifest, accounts, tracking },
      accountId,
      transaction,
      (account, parentAccount, tx) => {
        family = getMainAccount(account, parentAccount).currency.family;
        return promisifyUiHandler<SignedOperation>({
          session: bridgeSession,
          invokeUi: ({ onSuccess, onError }) =>
            uiTxSignRaw({
              account,
              parentAccount,
              transaction: tx,
              broadcast,
              options,
              requestGroupId: getSignatureRequestGroupId(meta),
              onSuccess,
              onError,
            }),
          onSuccess: () => tracking.signRawTransactionSuccess(manifest),
          onFail: () => tracking.signRawTransactionFail(manifest),
        });
      },
    );

    let hash: string | undefined;
    if (broadcast) {
      hash = await broadcastTransactionLogic(
        { manifest, accounts, tracking },
        accountId,
        signedOperation,
        async (account, parentAccount, signedOperation) => {
          const bridge = await getAccountBridge(account, parentAccount);
          // The main frame may have moved to another origin while the bridge was prepared.
          bridgeSession.assertOpen();
          const mainAccount = getMainAccount(account, parentAccount);

          const networkId =
            account.type === "TokenAccount" ? account.token.parentCurrencyId : account.currency.id;

          const broadcastTrackingData = {
            sourceCurrency:
              account.type === "TokenAccount" ? account.token.name : account.currency.name,
            network: networkId,
          };

          let optimisticOperation: Operation = signedOperation.operation;

          if (!getEnv("DISABLE_TRANSACTION_BROADCAST")) {
            try {
              optimisticOperation = await bridge.broadcast({
                account: mainAccount,
                signedOperation,
                broadcastConfig: {
                  mevProtected: !!config.mevProtected,
                  source: { type: "live-app", name: manifest.id },
                },
              });
              tracking.broadcastSuccess(manifest, broadcastTrackingData);
            } catch (error) {
              tracking.broadcastFail(manifest, broadcastTrackingData);
              throw error;
            }
          }

          uiTxBroadcast?.(account, parentAccount, mainAccount, optimisticOperation);

          return optimisticOperation.hash;
        },
      );
    }

    return {
      // Consumers decode `signedTransactionHex` as hex; `combine` returns base64.
      signedTransactionHex:
        family === "solana"
          ? Buffer.from(signedOperation.signature, "base64").toString("hex")
          : signedOperation.signature,
      transactionHash: hash,
    };
  };
}
