import type { AccountLike, AnyMessage } from "@ledgerhq/types-live";
import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import { getSignatureRequestGroupId } from "@features/platform-wallet-api-signature-cancel";
import { signMessageLogic } from "../logic/signMessage";
import type { HandlerDeps } from "./types";
import { promisifyUiHandler } from "./promisifyUiHandler";

export function createMessageSignHandler(
  getDeps: () => Pick<
    HandlerDeps,
    "uiMessageSign" | "bridgeSession" | "manifest" | "accounts" | "tracking"
  >,
): WalletHandlers["message.sign"] {
  return ({ accountId, message, options, meta }) => {
    const { uiMessageSign, bridgeSession, manifest, accounts, tracking } = getDeps();
    if (!uiMessageSign) {
      throw new Error("message.sign UI handler not configured");
    }

    return signMessageLogic(
      { manifest, accounts, tracking },
      accountId,
      message.toString("hex"),
      (account: AccountLike, message: AnyMessage) =>
        promisifyUiHandler<string, Buffer>({
          session: bridgeSession,
          invokeUi: ({ onSuccess, onError, onCancel }) =>
            uiMessageSign({
              account,
              message,
              options,
              requestGroupId: getSignatureRequestGroupId(meta),
              onSuccess,
              onError,
              onCancel,
            }),
          onSuccess: () => tracking.signMessageSuccess(manifest),
          onFail: () => tracking.signMessageFail(manifest),
          mapResult: signature =>
            signature.startsWith("0x")
              ? Buffer.from(signature.replace("0x", ""), "hex")
              : Buffer.from(signature),
          cancelError: () => new UserRefusedOnDevice(),
        }),
      options?.path,
    );
  };
}
