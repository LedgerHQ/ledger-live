import type { Account, AccountLike } from "@ledgerhq/types-live";
import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import { accountToWalletAPIAccount } from "../converters";
import type { HandlerDeps } from "./types";

export function createAccountRequestHandler(
  getDeps: () => Pick<HandlerDeps, "uiAccountRequest" | "tracking" | "manifest" | "accountNames">,
): WalletHandlers["account.request"] {
  return async ({
    currencyIds,
    drawerConfiguration,
    areCurrenciesFiltered,
    useCase,
    uiUseCase,
  }) => {
    const { uiAccountRequest, tracking, manifest, accountNames } = getDeps();
    if (!uiAccountRequest) {
      throw new Error("account.request UI handler not configured");
    }

    tracking.requestAccountRequested(manifest);
    return new Promise((resolve, reject) => {
      let done = false;
      try {
        uiAccountRequest({
          currencyIds,
          drawerConfiguration,
          areCurrenciesFiltered,
          useCase,
          uiUseCase,
          onSuccess: (account: AccountLike, parentAccount: Account | undefined) => {
            if (done) return;
            done = true;
            try {
              tracking.requestAccountSuccess(manifest);
              resolve(accountToWalletAPIAccount(accountNames, account, parentAccount));
            } catch (error) {
              tracking.requestAccountFail(manifest);
              reject(error);
            }
          },
          onCancel: () => {
            if (done) return;
            done = true;
            tracking.requestAccountFail(manifest);
            reject(new Error("Canceled by user"));
          },
        });
      } catch (error) {
        tracking.requestAccountFail(manifest);
        reject(error);
      }
    });
  };
}
