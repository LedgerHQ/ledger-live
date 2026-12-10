import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import { getEnv } from "@shared/env";
import { getSignatureRequestGroupId } from "@features/platform-wallet-api-signature-cancel";
import { signRawTransactionLogic } from "../logic/signRawTransaction";
import { broadcastTransactionLogic } from "../logic/broadcastTransaction";
import { getAccountBridge } from "../../bridge";
import { getMainAccount } from "../../account";
import { SignPsbtAppNotAllowed } from "../../errors";
import { isBitcoinSignPsbtOptionsAllowed } from "../helpers";
import type { HandlerDeps } from "./types";
import { promisifyUiHandler } from "./promisifyUiHandler";

export function createBitcoinSignPsbtHandler(
  getDeps: () => Pick<
    HandlerDeps,
    "uiTxSignRaw" | "uiTxBroadcast" | "bridgeSession" | "manifest" | "accounts" | "tracking"
  >,
): WalletHandlers["bitcoin.signPsbt"] {
  return async ({ accountId, psbt, broadcast, options, meta }) => {
    const { uiTxSignRaw, uiTxBroadcast, bridgeSession, manifest, accounts, tracking } = getDeps();
    if (!uiTxSignRaw) {
      throw new Error("bitcoin.signPsbt UI handler not configured");
    }

    const signedOperation = await signRawTransactionLogic(
      { manifest, accounts, tracking },
      accountId,
      psbt,
      (account, parentAccount, tx) =>
        promisifyUiHandler<SignedOperation>({
          session: bridgeSession,
          invokeUi: ({ onSuccess, onError }) => {
            const { currency } = getMainAccount(account, parentAccount);
            if (!isBitcoinSignPsbtOptionsAllowed(currency, options)) {
              onError(
                new SignPsbtAppNotAllowed(
                  `Device app "${options?.hwAppId}" is not allowed for ${currency.id}`,
                ),
              );
              return;
            }
            uiTxSignRaw({
              account,
              parentAccount,
              transaction: tx,
              broadcast,
              options,
              requestGroupId: getSignatureRequestGroupId(meta),
              onSuccess,
              onError,
            });
          },
          onSuccess: () => tracking.signRawTransactionSuccess(manifest),
          onFail: () => tracking.signRawTransactionFail(manifest),
        }),
    );

    const rawData = signedOperation.rawData;
    if (!rawData || typeof rawData.psbtSigned !== "string") {
      throw new Error("Missing psbtSigned in signed operation rawData");
    }
    const psbtSigned = rawData.psbtSigned;

    if (broadcast) {
      const txHash = await broadcastTransactionLogic(
        { manifest, accounts, tracking },
        accountId,
        signedOperation,
        async (account, parentAccount, signedOperation) => {
          const bridge = await getAccountBridge(account, parentAccount);
          // The main frame may have moved to another origin while the bridge was prepared.
          bridgeSession.assertOpen();
          const mainAccount = getMainAccount(account, parentAccount);

          let optimisticOperation: Operation = signedOperation.operation;

          const networkId =
            account.type === "TokenAccount" ? account.token.parentCurrencyId : account.currency.id;

          const broadcastTrackingData = {
            sourceCurrency:
              account.type === "TokenAccount" ? account.token.name : account.currency.name,
            network: networkId,
          };

          if (!getEnv("DISABLE_TRANSACTION_BROADCAST")) {
            try {
              optimisticOperation = await bridge.broadcast({
                account: mainAccount,
                signedOperation,
              });
              tracking.broadcastSuccess(manifest, broadcastTrackingData);
            } catch (error) {
              tracking.broadcastFail(manifest, broadcastTrackingData);
              throw error;
            }
          }

          if (uiTxBroadcast) {
            uiTxBroadcast(account, parentAccount, mainAccount, optimisticOperation);
          }

          return optimisticOperation.hash;
        },
      );

      return { psbtSigned, txHash };
    }

    return { psbtSigned };
  };
}
