import React, { forwardRef, useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import { Operation, SignedOperation, AnyAccountId } from "@ledgerhq/types-live";
import { useBroadcastOperationToast } from "LLD/hooks/useBroadcastOperationToast";
import {
  receiveOnAccountLogic,
  signTransactionLogic,
  completeExchangeLogic,
  CompleteExchangeRequest,
  CompleteExchangeUiRequest,
  signMessageLogic,
} from "@ledgerhq/live-common/platform/logic";
import { serializePlatformSignedTransaction } from "@ledgerhq/live-common/platform/serializers";
import { useJSONRPCServer } from "@ledgerhq/live-common/platform/JSONRPCServer";
import { withPlatformAPIPermissions } from "@ledgerhq/live-common/platform/permissions";
import {
  RawPlatformSignedTransaction,
  RawPlatformTransaction,
} from "@ledgerhq/live-common/platform/rawTypes";
import {
  useListPlatformAccounts,
  useListPlatformCurrencies,
} from "@ledgerhq/live-common/platform/react";
import trackingWrapper from "@ledgerhq/live-common/platform/tracking";
import { useFeatureFlaggedCurrencies } from "@features/platform-currencies";
import useEnv from "@features/platform-env";
import { openModal } from "../../actions/modals";
import { flattenAccountsSelector } from "~/renderer/reducers/accounts";
import BigSpinner from "../BigSpinner";
import { track } from "@shared/analytics";
import {
  requestAccountLogic,
  broadcastTransactionLogic,
  RequestAccountParams,
} from "./LiveAppSDKLogic";
import { Loader } from "./styled";
import { WebviewAPI, WebviewProps } from "./types";
import { useWebviewState } from "./helpers";
import type { BridgeSession } from "@ledgerhq/live-common/wallet-api/bridgeSession";
import { useWebviewBridgeMessages, useWebviewBridgeSession } from "./bridge";
import type { WebviewBridgeMessage } from "~/bridge/contract";
import { NetworkErrorScreen } from "./NetworkError";
import { mevProtectionSelector } from "~/renderer/reducers/settings";
import { walletSelector } from "~/renderer/reducers/wallet";
import { HOOKS_TRACKING_LOCATIONS } from "~/renderer/analytics/hooks/variables";
import { setFlowValue, setSourceValue } from "~/renderer/reducers/modularDialog";
import { useOpenAssetAndAccount } from "LLD/features/ModularDialog/hooks/useOpenAssetAndAccount";
import { useFeature } from "@features/platform-feature-flags";
import { setOriginFlow } from "~/renderer/analytics/originFlow";
import { getTrackingRouteLiveAppSource } from "./analytics";

export const PlatformAPIWebview = forwardRef<WebviewAPI, WebviewProps>(
  ({ manifest, inputs = {}, onStateChange, webviewPolicy }, ref) => {
    const manifestDomainCheckEnabled = useFeature("lldWebviewManifestDomainCheck")?.enabled;
    const enforcePermissions = !!useFeature("platformApiEnforcePermissions")?.enabled;
    const {
      webviewState,
      webviewRef,
      setWebviewRef,
      webviewProps,
      webviewPartition,
      handleRefresh,
    } = useWebviewState(
      {
        manifest,
        inputs,
        manifestDomainCheckEnabled,
        webviewPolicy,
      },
      ref,
    );

    const tracking = useMemo(
      () =>
        trackingWrapper(
          (
            eventName: string,
            properties?: Record<string, unknown> | null,
            mandatory?: boolean | null,
          ) =>
            track(
              eventName,
              {
                ...properties,
                flowInitiatedFrom: getTrackingRouteLiveAppSource(),
              },
              { mandatory: !!mandatory },
            ),
        ),
      [],
    );

    useEffect(() => {
      if (onStateChange) {
        onStateChange(webviewState);
      }
    }, [webviewState, onStateChange]);

    const dispatch = useDispatch();
    const accounts = useSelector(flattenAccountsSelector);
    const mevProtected = useSelector(mevProtectionSelector);
    const showBroadcastToast = useBroadcastOperationToast();

    const [widgetLoaded, setWidgetLoaded] = useState(false);

    const walletState = useSelector(walletSelector);
    const listAccounts = useListPlatformAccounts(walletState.accountNames, accounts);
    const { deactivatedCurrencyIds: _deactivatedCurrencyIds } = useFeatureFlaggedCurrencies(
      !!useEnv("MOCK"),
    );
    const deactivatedCurrencyIds = useMemo(
      () => new Set(_deactivatedCurrencyIds),
      [_deactivatedCurrencyIds],
    );
    const listCurrencies = useListPlatformCurrencies(deactivatedCurrencyIds);

    const { openAssetAndAccountPromise } = useOpenAssetAndAccount();

    const openAssetAndAccountSelector = useCallback(
      (currencyIds?: string[]) =>
        openAssetAndAccountPromise({
          currencies: currencyIds,
          areCurrenciesFiltered: currencyIds && currencyIds.length > 0,
        }),
      [openAssetAndAccountPromise],
    );

    const requestAccount = useCallback(
      (request: RequestAccountParams, session: BridgeSession) => {
        const source = getTrackingRouteLiveAppSource();

        const flow = manifest.name;

        dispatch(setFlowValue(flow));
        setOriginFlow(flow);
        dispatch(setSourceValue(source));

        return requestAccountLogic(
          walletState.accountNames,
          { manifest },
          request,
          deactivatedCurrencyIds,
          (currencyIds?: string[]) => session.trackUiFlow(openAssetAndAccountSelector(currencyIds)),
        );
      },
      [
        manifest,
        dispatch,
        walletState.accountNames,
        deactivatedCurrencyIds,
        openAssetAndAccountSelector,
      ],
    );

    const receiveOnAccount = useCallback(
      ({ accountId }: { accountId: AnyAccountId }, session: BridgeSession) =>
        receiveOnAccountLogic(
          walletState.accountNames,
          { manifest, accounts, tracking },
          accountId,
          (account, parentAccount, accountAddress) => {
            // FIXME: handle address rejection (if user reject address, we don't end up in onResult nor in onCancel 🤔)
            return session.trackUiFlow(
              new Promise((resolve, reject) =>
                dispatch(
                  openModal("MODAL_EXCHANGE_CRYPTO_DEVICE", {
                    account,
                    parentAccount,
                    onResult: () => {
                      tracking.platformReceiveSuccess(manifest);
                      resolve(accountAddress);
                    },
                    onCancel: (error: Error) => {
                      tracking.platformReceiveFail(manifest);
                      reject(error);
                    },
                    onClose: () => {
                      tracking.platformReceiveFail(manifest);
                      reject(new UserRefusedOnDevice());
                    },
                    verifyAddress: true,
                  }),
                ),
              ),
            );
          },
        ),
      [walletState.accountNames, manifest, accounts, dispatch, tracking],
    );

    const signTransaction = useCallback(
      (
        {
          accountId,
          transaction,
          params,
        }: {
          accountId: AnyAccountId;
          transaction: RawPlatformTransaction;
          params?: {
            /**
             * The name of the Ledger Nano app to use for the signing process
             */
            useApp: string;
          };
        },
        session: BridgeSession,
      ) => {
        return signTransactionLogic(
          { manifest, accounts, tracking },
          accountId,
          transaction,
          session.whileOpen((account, parentAccount, { canEditFees, hasFeesProvided, liveTx }) => {
            return session.trackUiFlow(
              new Promise((resolve, reject) =>
                dispatch(
                  openModal("MODAL_SIGN_TRANSACTION", {
                    canEditFees,
                    stepId: canEditFees && !hasFeesProvided ? "amount" : "summary",
                    transactionData: liveTx,
                    useApp: params?.useApp,
                    account,
                    parentAccount,
                    location: HOOKS_TRACKING_LOCATIONS.genericDAppTransactionSend,
                    onResult: async (signedOperation: SignedOperation) => {
                      tracking.platformSignTransactionSuccess(manifest);
                      resolve(await serializePlatformSignedTransaction(signedOperation));
                    },
                    onCancel: (error: Error) => {
                      tracking.platformSignTransactionFail(manifest);
                      reject(error);
                    },
                  }),
                ),
              ),
            );
          }),
        );
      },
      [manifest, dispatch, accounts, tracking],
    );

    const broadcastTransaction = useCallback(
      async (
        {
          accountId,
          signedTransaction,
        }: {
          accountId: AnyAccountId;
          signedTransaction: RawPlatformSignedTransaction;
        },
        session: BridgeSession,
      ) => {
        return broadcastTransactionLogic(
          { manifest, dispatch, accounts, tracking, mevProtected },
          accountId,
          signedTransaction,
          showBroadcastToast,
          session,
        );
      },
      [manifest, accounts, showBroadcastToast, dispatch, tracking, mevProtected],
    );

    const startExchange = useCallback(
      ({ exchangeType }: { exchangeType: number }, session: BridgeSession) => {
        tracking.platformStartExchangeRequested(manifest);

        return session.trackUiFlow(
          new Promise((resolve, reject) =>
            dispatch(
              openModal("MODAL_PLATFORM_EXCHANGE_START", {
                exchangeType,
                onResult: (result: { nonce: string }) => {
                  tracking.platformStartExchangeSuccess(manifest);
                  resolve(result.nonce);
                },
                onCancel: (cancelResult: { error: Error }) => {
                  tracking.platformStartExchangeFail(manifest);
                  reject(cancelResult.error);
                },
              }),
            ),
          ),
        );
      },
      [manifest, dispatch, tracking],
    );

    const completeExchange = useCallback(
      (completeRequest: CompleteExchangeRequest, session: BridgeSession) => {
        return completeExchangeLogic(
          { manifest, accounts, tracking },
          completeRequest,
          session.whileOpen(
            ({
              provider,
              exchange,
              transaction,
              binaryPayload,
              signature,
              exchangeType,
            }: CompleteExchangeUiRequest): Promise<Operation> =>
              session.trackUiFlow(
                new Promise((resolve, reject) => {
                  dispatch(
                    openModal("MODAL_PLATFORM_EXCHANGE_COMPLETE", {
                      provider,
                      exchange,
                      transaction,
                      binaryPayload,
                      signature,
                      exchangeType,
                      onResult: (operation: Operation) => {
                        tracking.platformCompleteExchangeSuccess(manifest);
                        resolve(operation);
                      },
                      onCancel: (error: Error) => {
                        tracking.platformCompleteExchangeFail(manifest);
                        reject(error);
                      },
                    }),
                  );
                }),
              ),
          ),
        );
      },
      [accounts, dispatch, manifest, tracking],
    );

    const signMessage = useCallback(
      (
        { accountId, message }: { accountId: AnyAccountId; message: string },
        session: BridgeSession,
      ) => {
        return signMessageLogic(
          { manifest, accounts, tracking },
          accountId,
          message,
          session.whileOpen((account, message) =>
            session.trackUiFlow(
              new Promise((resolve, reject) => {
                dispatch(
                  openModal("MODAL_SIGN_MESSAGE", {
                    message,
                    account,
                    onConfirmationHandler: (signature: string) => {
                      tracking.platformSignMessageSuccess(manifest);
                      resolve(signature);
                    },
                    onFailHandler: (err: Error) => {
                      tracking.platformSignMessageFail(manifest);
                      reject(err);
                    },
                    onClose: () => {
                      tracking.platformSignMessageUserRefused(manifest);
                      reject(new UserRefusedOnDevice());
                    },
                  }),
                );
              }),
            ),
          ),
        );
      },
      [accounts, dispatch, manifest, tracking],
    );

    const handlers = useMemo(
      () =>
        withPlatformAPIPermissions(
          {
            "account.list": listAccounts,
            "currency.list": listCurrencies,
            "account.request": requestAccount,
            "account.receive": receiveOnAccount,
            "transaction.sign": signTransaction,
            "transaction.broadcast": broadcastTransaction,
            "exchange.start": startExchange,
            "exchange.complete": completeExchange,
            "message.sign": signMessage,
          },
          manifest,
          enforcePermissions,
        ),
      [
        manifest,
        enforcePermissions,
        listAccounts,
        listCurrencies,
        requestAccount,
        receiveOnAccount,
        signTransaction,
        broadcastTransaction,
        startExchange,
        completeExchange,
        signMessage,
      ],
    );

    const bridge = useWebviewBridgeSession(webviewRef, webviewState.url);

    useJSONRPCServer(handlers, bridge.session);

    const { accept } = bridge;
    const handleBridgeMessage = useCallback(
      ({ origin, channel, message }: WebviewBridgeMessage) => {
        if (channel !== "webviewToParent" || typeof message !== "string") return;
        accept(origin)?.receive(message);
      },
      [accept],
    );

    useWebviewBridgeMessages(webviewRef, handleBridgeMessage);

    useEffect(() => {
      tracking.platformLoad(manifest);
      // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [manifest]);

    const handleLoad = useCallback(() => {
      tracking.platformLoadSuccess(manifest);
      setWidgetLoaded(true);
    }, [manifest, tracking]);

    useEffect(() => {
      const webview = webviewRef.current;

      if (webview) {
        webview.addEventListener("did-finish-load", handleLoad);
      }

      return () => {
        if (webview) {
          webview.removeEventListener("did-finish-load", handleLoad);
        }
      };
      // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [handleLoad]);

    const isNetworkErrorVisible = !webviewState.loading && webviewState.isAppUnavailable;

    const webviewStyle = useMemo(() => {
      return {
        opacity: widgetLoaded ? 1 : 0,
        border: "none",
        width: "100%",
        flex: 1,
        transition: "opacity 200ms ease-out",
        ...(isNetworkErrorVisible ? { display: "none" } : {}),
      };
    }, [widgetLoaded, isNetworkErrorVisible]);

    return (
      <>
        {isNetworkErrorVisible && <NetworkErrorScreen refresh={handleRefresh} />}
        <webview
          ref={setWebviewRef}
          /**
           * There seems to be an issue between Electron webview and styled-components
           * (and React more broadly, cf. comment below).
           * When using a styled webview component, the `allowpopups` prop does not
           * seem to be set
           */
          style={webviewStyle}
          // eslint-disable-next-line react/no-unknown-property
          preload={`file://${window.api.appDirname}/webviewPreloader.bundle.js`}
          /**
           * There seems to be an issue between Electron webview and react
           * Hence, the normal `allowpopups` prop does not work and we need to
           * explicitly set its value to "true" as a string
           * cf. https://github.com/electron/electron/issues/6046
           */
          // @ts-expect-error: see above comment
          // eslint-disable-next-line react/no-unknown-property
          allowpopups="true"
          {...webviewProps}
          {...webviewPartition}
        />
        {!widgetLoaded && !isNetworkErrorVisible ? (
          <Loader>
            <BigSpinner size={50} />
          </Loader>
        ) : null}
      </>
    );
  },
);

PlatformAPIWebview.displayName = "PlatformAPIWebview";
