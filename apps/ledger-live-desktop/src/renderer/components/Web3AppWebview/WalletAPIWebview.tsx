import { app } from "~/renderer/bridge";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import { useWalletApiSignatureQueue } from "@features/platform-wallet-api-sign";
import { handlers as signatureCancelHandlers } from "@features/platform-wallet-api-signature-cancel";
import { ExchangeType, type UiHook } from "@ledgerhq/live-common/wallet-api/handlers/types";
import { useConfig } from "@ledgerhq/live-common/wallet-api/react/useConfig";
import { useDappSessionUiHook } from "@ledgerhq/live-common/wallet-api/react/useDappSessionUiHook";
import { useWalletAPIServer } from "@ledgerhq/live-common/wallet-api/react/useWalletAPIServer";
import type { WalletApiDeviceIntentSignMessageRequest } from "LLD/features/WalletApiSignature/components/MessageSignatureDialog/types";
import type { WalletApiDeviceIntentSignRequest } from "LLD/features/WalletApiSignature/components/TransactionSignatureDialog/types";
import trackingWrapper, { TrackingAPI } from "@ledgerhq/live-common/wallet-api/tracking";
import { AppManifest, WalletAPIServer } from "@ledgerhq/live-common/wallet-api/types";
import type { DappProviders } from "@ledgerhq/live-common/platform/types";
import { useDappLogic } from "@ledgerhq/live-common/wallet-api/react/useDappLogic";
import { Operation } from "@ledgerhq/types-live";
import React, {
  type RefObject,
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { userIdSelector } from "@domain/entity-client-identity";
import { openExchangeDrawer } from "~/renderer/actions/UI";
import { track } from "@shared/analytics";
import { useBroadcastOperationToast } from "LLD/hooks/useBroadcastOperationToast";
import { mevProtectionSelector, shareAnalyticsSelector } from "~/renderer/reducers/settings";
import { walletSelector } from "~/renderer/reducers/wallet";
import { getStoreValue, setStoreValue } from "~/renderer/store";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import { openModal } from "~/renderer/actions/modals";
import { openAccountPublicKeyUnavailableDialog } from "LLD/features/AccountPublicKeyUnavailableDialog/accountPublicKeyUnavailableDialog";
import { flattenAccountsSelector } from "~/renderer/reducers/accounts";
import BigSpinner from "../BigSpinner";
import { NetworkErrorScreen } from "./NetworkError";
import { DappAccountGate } from "./DappAccountGate";
import { getAttachedWebview, useWebviewState } from "./helpers";
import { useWebviewBridgeMessages, useWebviewBridgeSession } from "./bridge";
import type { WebviewBridgeMessage } from "~/bridge/contract";
import { Loader as StyledLoader } from "./styled";
import { WebviewAPI, WebviewProps, WebviewTag } from "./types";
import { HOOKS_TRACKING_LOCATIONS } from "~/renderer/analytics/hooks/variables";
import { setFlowValue, setSourceValue } from "~/renderer/reducers/modularDialog";
import { useDrawerConfiguration } from "@ledgerhq/live-common/wallet-api/ModularDrawer/useDrawerConfiguration";
import { useOpenAssetAndAccount } from "LLD/features/ModularDialog/hooks/useOpenAssetAndAccount";
import { MessageSignatureDialog } from "LLD/features/WalletApiSignature/components/MessageSignatureDialog";
import { TransactionSignatureDialog } from "LLD/features/WalletApiSignature/components/TransactionSignatureDialog";
import { useDeviceIntentSignEnabled } from "LLD/features/WalletApiSignature/hooks/useDeviceIntentSignEnabled";
import { ExchangeDeviceDialog } from "LLD/features/WalletApiExchange/components/ExchangeDeviceDialog";
import { useSignatureOwnership } from "LLD/features/WalletApiExchange/hooks/useSignatureOwnership";
import { deviceOwnership, ExchangeDeviceBusy } from "LLD/features/WalletApiExchange/session";
import { useFeature } from "@features/platform-feature-flags";
import { setOriginFlow } from "~/renderer/analytics/originFlow";
import { getTrackingRouteLiveAppSource } from "./analytics";

const wallet = { name: "ledger-live-desktop", version: __APP_VERSION__ };

type UseUiHookParams = Readonly<{
  manifest: AppManifest;
  tracking: TrackingAPI;
  requestDeviceIntentSign: (request: WalletApiDeviceIntentSignRequest) => void;
  requestDeviceIntentSignMessage: (request: WalletApiDeviceIntentSignMessageRequest) => void;
}>;

function useUiHook({
  manifest,
  tracking,
  requestDeviceIntentSign,
  requestDeviceIntentSignMessage,
}: UseUiHookParams): UiHook {
  const showBroadcastToast = useBroadcastOperationToast();
  const dispatch = useDispatch();
  const { createDrawerConfiguration } = useDrawerConfiguration();
  const deviceIntentSignEnabled = useDeviceIntentSignEnabled(manifest.id);

  const source = getTrackingRouteLiveAppSource();

  const flow = manifest.name;

  const { openAssetAndAccount } = useOpenAssetAndAccount();

  const connectDevice = useCallback<UiHook["device.select"]>(
    ({ appName, onSuccess, onCancel }) => {
      if (deviceOwnership.exchanging) throw new ExchangeDeviceBusy();
      app.show();
      dispatch(
        openModal("MODAL_CONNECT_DEVICE", {
          appName,
          allowNonOnboardedDevice: true,
          onResult: onSuccess,
          onCancel,
        }),
      );
    },
    [dispatch],
  );

  return useMemo(
    () => ({
      "account.request": ({
        currencyIds,
        drawerConfiguration,
        areCurrenciesFiltered,
        useCase,
        uiUseCase,
        onSuccess,
        onCancel,
      }) => {
        app.show();

        // We agree that for useCase, we should send max 50 currencies if provided else use only useCase (e.g. buy)
        const shouldUseCurrencies =
          (useCase && currencyIds && currencyIds.length <= 50) || !useCase;

        dispatch(setFlowValue(flow));
        setOriginFlow(flow);
        dispatch(setSourceValue(source));

        const finalDrawerConfiguration = createDrawerConfiguration(drawerConfiguration, useCase);

        openAssetAndAccount({
          drawerConfiguration: finalDrawerConfiguration,
          currencies: areCurrenciesFiltered && shouldUseCurrencies ? currencyIds : undefined,
          areCurrenciesFiltered,
          useCase,
          uiUseCase,
          onSuccess,
          onCancel,
        });
      },
      "account.receive": ({
        account,
        parentAccount,
        accountAddress,
        onSuccess,
        onError,
        onCancel,
      }) => {
        if (deviceOwnership.exchanging) return onError(new ExchangeDeviceBusy());
        app.show();
        dispatch(
          openModal("MODAL_EXCHANGE_CRYPTO_DEVICE", {
            account,
            parentAccount,
            onResult: () => {
              onSuccess(accountAddress);
            },
            onCancel: onError,
            onClose: onCancel,
            verifyAddress: true,
          }),
        );
      },
      "account.publicKeyUnavailable": () => {
        app.show();
        dispatch(openAccountPublicKeyUnavailableDialog());
      },
      "message.sign": ({
        account,
        message,
        options,
        requestGroupId,
        onSuccess,
        onError,
        onCancel,
      }) => {
        if (deviceOwnership.exchanging) return onError(new ExchangeDeviceBusy());
        app.show();
        if (deviceIntentSignEnabled) {
          requestDeviceIntentSignMessage({
            account,
            parentAccount: undefined,
            message,
            appName: options?.hwAppId,
            dependencies: options?.dependencies,
            manifestId: manifest.id,
            manifestName: manifest.name,
            requestGroupId,
            onSuccess,
            onError,
            onCancel,
          });
          return;
        }
        dispatch(
          openModal("MODAL_SIGN_MESSAGE", {
            account,
            message,
            useApp: options?.hwAppId,
            dependencies: options?.dependencies,
            onConfirmationHandler: onSuccess,
            onFailHandler: onError,
            onClose: onCancel,
          }),
        );
      },
      "storage.get": ({ key, storeId }) => {
        return getStoreValue(key, storeId);
      },
      "storage.set": ({ key, value, storeId }) => {
        return setStoreValue(key, value, storeId);
      },
      "transaction.sign": ({
        account,
        parentAccount,
        signFlowInfos: { canEditFees, hasFeesProvided, liveTx },
        options,
        requestGroupId,
        onSuccess,
        onError,
      }) => {
        if (deviceOwnership.exchanging) return onError(new ExchangeDeviceBusy());
        app.show();
        if (deviceIntentSignEnabled) {
          requestDeviceIntentSign({
            account,
            parentAccount: parentAccount ?? undefined,
            liveTx,
            canEditFees,
            hasFeesProvided,
            appName: options?.hwAppId,
            dependencies: options?.dependencies,
            manifestId: manifest.id,
            manifestName: manifest.name,
            requestGroupId,
            onSuccess,
            onError,
          });
          return;
        }
        dispatch(
          openModal("MODAL_SIGN_TRANSACTION", {
            canEditFees,
            stepId: canEditFees && !hasFeesProvided ? "amount" : "summary",
            transactionData: liveTx,
            useApp: options?.hwAppId,
            dependencies: options?.dependencies,
            account,
            parentAccount,
            onResult: onSuccess,
            onCancel: onError,
            manifestId: manifest.id,
            manifestName: manifest.name,
            location: HOOKS_TRACKING_LOCATIONS.genericDAppTransactionSend,
          }),
        );
      },
      "transaction.signRaw": ({
        account,
        parentAccount,
        transaction,
        broadcast,
        options,
        onSuccess,
        onError,
      }) => {
        if (deviceOwnership.exchanging) return onError(new ExchangeDeviceBusy());
        app.show();
        dispatch(
          openModal("MODAL_SIGN_RAW_TRANSACTION", {
            transaction,
            broadcast,
            useApp: options?.hwAppId,
            dependencies: options?.dependencies,
            account,
            parentAccount,
            onResult: onSuccess,
            onCancel: onError,
            manifestId: manifest.id,
            manifestName: manifest.name,
            location: HOOKS_TRACKING_LOCATIONS.wapiRawTransactionSend,
          }),
        );
      },
      "transaction.broadcast": (account, parentAccount, mainAccount, optimisticOperation) => {
        dispatch(
          updateAccountWithUpdater(mainAccount.id, a =>
            addPendingOperation(a, optimisticOperation),
          ),
        );

        showBroadcastToast({
          operationId: optimisticOperation.id,
          accountId: account.id,
          parentId: parentAccount?.id,
          onDetailsClick: () => tracking.broadcastOperationDetailsClick(manifest),
        });
      },
      "device.transport": connectDevice,
      "device.select": connectDevice,
      "exchange.start": ({ exchangeType, onSuccess, onCancel }) => {
        app.show();
        dispatch(
          openExchangeDrawer({
            type: "EXCHANGE_START",
            exchangeType: ExchangeType[exchangeType],
            onResult: result => {
              onSuccess(result.nonce);
            },
            onCancel: cancelResult => {
              onCancel(cancelResult.error);
            },
          }),
        );
      },
      "exchange.complete": ({ exchangeParams, onSuccess, onCancel }) => {
        app.show();
        dispatch(
          openExchangeDrawer({
            type: "EXCHANGE_COMPLETE",
            ...exchangeParams,
            onResult: (operation: Operation) => {
              onSuccess(operation.hash);
            },
            onCancel: (error: Error) => {
              onCancel(error);
            },
          }),
        );
      },
    }),
    [
      connectDevice,
      createDrawerConfiguration,
      deviceIntentSignEnabled,
      dispatch,
      flow,
      manifest,
      openAssetAndAccount,
      requestDeviceIntentSign,
      requestDeviceIntentSignMessage,
      showBroadcastToast,
      source,
      tracking,
    ],
  );
}

const useGetUserId = () => {
  const userId = useSelector(userIdSelector);
  return userId.exportUserIdForWalletAPI();
};

function useWebView(
  {
    manifest,
    customHandlers,
    currentAccountHistDb,
    setCurrentAccountHistDb,
    inputs,
  }: Pick<
    WebviewProps,
    "manifest" | "customHandlers" | "currentAccountHistDb" | "setCurrentAccountHistDb" | "inputs"
  >,
  webviewRef: RefObject<WebviewTag | null>,
  mainFrameUrl: string,
  tracking: TrackingAPI,
  serverRef: RefObject<WalletAPIServer | undefined>,
  customWebviewStyle?: React.CSSProperties,
) {
  const accounts = useSelector(flattenAccountsSelector);
  const mevProtected = useSelector(mevProtectionSelector);

  const {
    currentSignature,
    enqueueTransactionSignature,
    enqueueMessageSignature,
    closeCurrentSignature,
    clearSignatures,
    hasPendingSignatures,
    cancelSignatures,
  } = useWalletApiSignatureQueue<
    WalletApiDeviceIntentSignRequest,
    WalletApiDeviceIntentSignMessageRequest
  >();
  const deviceIntentSignEnabled = useDeviceIntentSignEnabled(manifest.id);
  const customHandlersWithSignatureCancel = useMemo(
    () =>
      deviceIntentSignEnabled
        ? { ...signatureCancelHandlers({ cancelSignatures }), ...customHandlers }
        : customHandlers,
    [cancelSignatures, customHandlers, deviceIntentSignEnabled],
  );

  useSignatureOwnership(hasPendingSignatures);
  const uiHook = useUiHook({
    manifest,
    tracking,
    requestDeviceIntentSign: enqueueTransactionSignature,
    requestDeviceIntentSignMessage: enqueueMessageSignature,
  });
  const shareAnalytics = useSelector(shareAnalyticsSelector);
  const userId = useGetUserId();
  const config = useConfig({
    appId: manifest.id,
    userId,
    tracking: shareAnalytics,
    wallet,
    mevProtected,
  });

  const webviewHook = useMemo(() => {
    return {
      reload: () => getAttachedWebview(webviewRef)?.reloadIgnoringCache(),
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bridge = useWebviewBridgeSession(webviewRef, mainFrameUrl, clearSignatures);

  const walletState = useSelector(walletSelector);

  const { widgetLoaded, onLoad, onReload, server } = useWalletAPIServer({
    accountNames: walletState.accountNames,
    manifest,
    accounts,
    tracking,
    config,
    webviewHook,
    uiHook,
    customHandlers: customHandlersWithSignatureCancel,
    bridgeSession: bridge.session,
    acquireDeviceTransport: deviceOwnership.acquireDeviceTransport,
  });

  useEffect(() => {
    serverRef.current = server;

    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [server]);

  // A dapp request opens its UI, and is broadcast, only while the session it came from is open.
  const dappUiHook = useDappSessionUiHook(bridge.session, uiHook);
  const { onDappMessage, noAccounts, isLoadingAccounts } = useDappLogic({
    manifest,
    accounts,
    uiHook: dappUiHook,
    postMessage: bridge.session.send,
    currentAccountHistDb: currentAccountHistDb,
    setCurrentAccountHistDb: setCurrentAccountHistDb,
    tracking,
    initialAccountId: inputs?.accountId?.toString(),
    referrer: inputs?.referrer?.toString(),
    mevProtected,
    session: bridge.session,
  });

  // A queued dapp message runs once its session is active, with the handler of that session.
  const onDappMessageRef = useRef(onDappMessage);
  useLayoutEffect(() => {
    onDappMessageRef.current = onDappMessage;
  }, [onDappMessage]);

  const { accept } = bridge;
  const handleBridgeMessage = useCallback(
    ({ origin, channel, message }: WebviewBridgeMessage) => {
      const session = accept(origin);
      if (!session) return;
      if (channel === "webviewToParent" && typeof message === "string") {
        session.receive(message);
      }
      if (channel === "dappToParent" && typeof message === "object" && message !== null) {
        session.deliver(() =>
          onDappMessageRef.current(message as Parameters<typeof onDappMessage>[0]),
        );
      }
    },
    [accept],
  );

  useWebviewBridgeMessages(webviewRef, handleBridgeMessage);

  useEffect(() => {
    const webview = webviewRef.current;

    if (webview) {
      webview.addEventListener("did-finish-load", onLoad);
    }

    return () => {
      if (webview) {
        webview.removeEventListener("did-finish-load", onLoad);
      }
    };
    // noAccounts: the webview only mounts once DappAccountGate is gone.
  }, [onLoad, webviewRef, noAccounts]);

  const webviewStyle = useMemo(() => {
    return {
      opacity: widgetLoaded ? 1 : 0,
      border: "none",
      width: "100%",
      height: "100%",
      flex: 1,
      transition: "opacity 200ms ease-out",
      ...(customWebviewStyle || {}),
    };
  }, [customWebviewStyle, widgetLoaded]);

  return {
    webviewRef,
    widgetLoaded,
    onReload,
    webviewStyle,
    noAccounts,
    isLoadingAccounts,
    exchangeSignal: bridge.session.signal,
    currentSignature,
    closeCurrentSignature,
  };
}

export const WalletAPIWebview = forwardRef<WebviewAPI, WebviewProps>(
  (
    {
      manifest,
      inputs = {},
      currentAccountHistDb,
      setCurrentAccountHistDb,
      currentAccountHistDbLoaded,
      customHandlers,
      onStateChange,
      hideLoader,
      webviewStyle: customWebviewStyle,
      Loader = DefaultLoader,
    },
    ref,
  ) => {
    const manifestDomainCheckEnabled = useFeature("lldWebviewManifestDomainCheck")?.enabled;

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

    const serverRef = useRef<WalletAPIServer>(undefined);

    const {
      webviewState,
      webviewRef,
      setWebviewRef,
      webviewProps,
      handleRefresh,
      webviewPartition,
    } = useWebviewState(
      {
        manifest,
        inputs,
        manifestDomainCheckEnabled,
      },
      ref,
      serverRef,
    );
    useEffect(() => {
      if (onStateChange) {
        onStateChange(webviewState);
      }
    }, [webviewState, onStateChange]);

    const {
      webviewStyle,
      widgetLoaded,
      noAccounts,
      isLoadingAccounts,
      exchangeSignal,
      currentSignature,
      closeCurrentSignature,
    } = useWebView(
      {
        manifest,
        customHandlers,
        currentAccountHistDb,
        setCurrentAccountHistDb,
        inputs,
      },
      webviewRef,
      webviewState.url,
      tracking,
      serverRef,
      customWebviewStyle,
    );
    const isNetworkErrorVisible = !webviewState.loading && webviewState.isAppUnavailable;
    const displayedWebviewStyle = useMemo(
      () => (isNetworkErrorVisible ? { ...webviewStyle, display: "none" } : webviewStyle),
      [isNetworkErrorVisible, webviewStyle],
    );

    const isDapp = !!manifest.dapp;
    const preloader = getWebviewPreloader(manifest.dapp?.provider);

    if (isDapp && noAccounts && setCurrentAccountHistDb) {
      return (
        <DappAccountGate
          manifest={manifest}
          isLoadingAccounts={isLoadingAccounts}
          currentAccountHistDbLoaded={currentAccountHistDbLoaded}
          setCurrentAccountHistDb={setCurrentAccountHistDb}
          Loader={Loader}
        />
      );
    }

    return (
      <>
        {isNetworkErrorVisible && <NetworkErrorScreen refresh={handleRefresh} />}
        <webview
          ref={setWebviewRef}
          /**
           * There seem to be an issue between Electron webview and styled-components
           * (and React more broadly, cf. comment below).
           * When using a styled webview componennt, the `allowpopups` prop does not
           * seem to be set
           */
          style={displayedWebviewStyle}
          preload={`file://${window.api.appDirname}/${preloader}.bundle.js`}
          /**
           * There seems to be an issue between Electron webview and react
           * Hence, the normal `allowpopups` prop does not work and we need to
           * explicitly set its value to "true" as a string
           * cf. https://github.com/electron/electron/issues/6046
           */
          // @ts-expect-error: see above comment
          allowpopups="true"
          {...webviewProps}
          webpreferences={`nativeWindowOpen=no,${webviewProps.webpreferences}`}
          {...webviewPartition}
        />
        {!hideLoader ? <Loader manifest={manifest} isLoading={!widgetLoaded} /> : null}
        <ExchangeDeviceDialog signal={exchangeSignal} />
        {currentSignature?.type === "transaction" && (
          <TransactionSignatureDialog
            key={currentSignature.id}
            request={currentSignature.request}
            onClose={closeCurrentSignature}
          />
        )}
        {currentSignature?.type === "message" && (
          <MessageSignatureDialog
            key={currentSignature.id}
            request={currentSignature.request}
            onClose={closeCurrentSignature}
          />
        )}
      </>
    );
  },
);

const DAPP_PRELOADER_BY_PROVIDER: Partial<Record<DappProviders, string>> = {
  evm: "webviewDappPreloader",
};

export function getWebviewPreloader(provider: DappProviders | undefined): string {
  return (provider && DAPP_PRELOADER_BY_PROVIDER[provider]) ?? "webviewPreloader";
}

function DefaultLoader({ isLoading }: { isLoading: boolean }) {
  if (!isLoading) return null;

  return (
    <StyledLoader>
      <BigSpinner size={50} />
    </StyledLoader>
  );
}

WalletAPIWebview.displayName = "WalletAPIWebview";
