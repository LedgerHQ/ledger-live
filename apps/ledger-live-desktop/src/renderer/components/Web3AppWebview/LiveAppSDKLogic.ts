import { Dispatch } from "redux";
import {
  Account,
  AccountLike,
  Operation,
  SignedOperation,
  AnyAccountId,
} from "@ledgerhq/types-live";
import { addPendingOperation, getMainAccount } from "@ledgerhq/live-common/account/index";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { getEnv } from "@shared/env";
import type { ShowBroadcastToast } from "LLD/hooks/useBroadcastOperationToast";
import { accountToPlatformAccount } from "@ledgerhq/live-common/platform/converters";
import { broadcastTransactionLogic as broadcastTransactionCommonLogic } from "@ledgerhq/live-common/platform/logic";
import { RawPlatformSignedTransaction } from "@ledgerhq/live-common/platform/rawTypes";
import { serializePlatformAccount } from "@ledgerhq/live-common/platform/serializers";
import trackingWrapper from "@ledgerhq/live-common/platform/tracking";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { BridgeSessionClosed } from "@ledgerhq/live-common/errors";
import type { BridgeSession } from "@ledgerhq/live-common/wallet-api/bridgeSession";
import { listSupportedCurrencies } from "@ledgerhq/live-common/currencies/index";
import { isPlatformSupportedCurrency } from "@ledgerhq/live-common/platform/helpers";
import { updateAccountWithUpdater } from "../../actions/accounts";
import { track } from "@shared/analytics";
import { type AccountNamesState } from "@domain/entity-account-name";
import { AssetAndAccountResult } from "LLD/features/ModularDialog/hooks/useOpenAssetAndAccount";

const trackingLiveAppSDKLogic = trackingWrapper((eventName, properties, mandatory) => {
  track(eventName, properties, { mandatory: !!mandatory });
});

type WebPlatformContext = {
  manifest: LiveAppManifest;
  dispatch: Dispatch;
  accounts: AccountLike[];
  tracking: typeof trackingLiveAppSDKLogic;
  mevProtected: boolean;
};

export type RequestAccountParams = {
  currencies?: string[];
  allowAddAccount?: boolean;
  includeTokens?: boolean;
  areCurrenciesFiltered?: boolean;
};
export const requestAccountLogic = async (
  accountNames: AccountNamesState,
  { manifest }: Omit<WebPlatformContext, "accounts" | "dispatch" | "tracking" | "mevProtected">,
  { currencies, includeTokens }: RequestAccountParams,
  deactivatedCurrencyIds: Set<string>,
  openAssetAndAccountSelector: (currencyIds?: string[]) => Promise<AssetAndAccountResult>,
) => {
  trackingLiveAppSDKLogic.platformRequestAccountRequested(manifest);

  /**
   * make sure currencies are strings
   * PS: yes `currencies` is properly typed as `string[]` but this typing only
   * works at build time and the `currencies` array is received at runtime from
   * JSONRPC requests. So we need to make sure the array is properly typed.
   */
  const safeCurrencies = currencies?.filter(c => typeof c === "string") ?? undefined;
  const currencyIds =
    !includeTokens && !safeCurrencies
      ? listSupportedCurrencies().reduce<string[]>((acc, currency) => {
          if (isPlatformSupportedCurrency(currency) && !deactivatedCurrencyIds.has(currency.id))
            acc.push(currency.id);
          return acc;
        }, [])
      : safeCurrencies;

  const { account, parentAccount } = await openAssetAndAccountSelector(currencyIds);

  return serializePlatformAccount(accountToPlatformAccount(accountNames, account, parentAccount));
};

export const broadcastTransactionLogic = (
  { manifest, dispatch, accounts, tracking, mevProtected }: WebPlatformContext,
  accountId: AnyAccountId,
  signedTransaction: RawPlatformSignedTransaction,
  showBroadcastToast: ShowBroadcastToast,
  session: BridgeSession,
): Promise<string> =>
  broadcastTransactionCommonLogic(
    { manifest, accounts, tracking },
    accountId,
    signedTransaction,
    async (
      account: AccountLike,
      parentAccount: Account | undefined,
      signedOperation: SignedOperation,
    ): Promise<string> => {
      const bridge = await getAccountBridge(account, parentAccount);
      // The main frame may have moved to another origin while the transaction was prepared.
      if (!session.isOpen) throw new BridgeSessionClosed();
      const mainAccount = getMainAccount(account, parentAccount);

      let optimisticOperation: Operation = signedOperation.operation;

      // FIXME: couldn't we use `useBroadcast` here?
      if (!getEnv("DISABLE_TRANSACTION_BROADCAST")) {
        try {
          optimisticOperation = await bridge.broadcast({
            account: mainAccount,
            signedOperation,
            broadcastConfig: {
              mevProtected,
              source: { type: "live-app", name: manifest.id },
            },
          });
          tracking.platformBroadcastSuccess(manifest);
        } catch (error) {
          tracking.platformBroadcastFail(manifest);
          throw error;
        }
      }

      dispatch(
        updateAccountWithUpdater(mainAccount.id, account =>
          addPendingOperation(account, optimisticOperation),
        ),
      );

      showBroadcastToast({
        operationId: optimisticOperation.id,
        accountId: account.id,
        parentId: parentAccount?.id,
        onDetailsClick: () => tracking.platformBroadcastOperationDetailsClick(manifest),
      });

      return optimisticOperation.hash;
    },
  );
