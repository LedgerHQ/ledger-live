import type { SignedOperation } from "@ledgerhq/types-live";
import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import { getSignatureRequestGroupId } from "@features/platform-wallet-api-signature-cancel";
import { getMainAccount } from "../../account";
import { signTransactionLogic } from "../logic/signTransaction";
import type { HandlerDeps } from "./types";
import { promisifyUiHandler } from "./promisifyUiHandler";

export function createTransactionSignHandler(
  getDeps: () => HandlerDeps,
): WalletHandlers["transaction.sign"] {
  return async ({ accountId, tokenCurrency, transaction, options, meta }) => {
    const { uiTxSign, manifest, accounts, tracking, bridgeSession } = getDeps();
    if (!uiTxSign) {
      throw new Error("transaction.sign UI handler not configured");
    }

    let family: string | undefined;
    const signedOperation = await signTransactionLogic(
      { manifest, accounts, tracking },
      accountId,
      transaction,
      (account, parentAccount, signFlowInfos) => {
        family = getMainAccount(account, parentAccount).currency.family;
        return promisifyUiHandler<SignedOperation>({
          invokeUi: ({ onSuccess, onError }) =>
            uiTxSign({
              account,
              parentAccount,
              signFlowInfos,
              options,
              requestGroupId: getSignatureRequestGroupId(meta),
              onSuccess,
              onError,
            }),
          onSuccess: () => tracking.signTransactionSuccess(manifest),
          onFail: () => tracking.signTransactionFail(manifest),
          session: bridgeSession,
        });
      },
      tokenCurrency,
    );

    return family === "solana"
      ? Buffer.from(signedOperation.signature, "base64")
      : Buffer.from(signedOperation.signature);
  };
}
