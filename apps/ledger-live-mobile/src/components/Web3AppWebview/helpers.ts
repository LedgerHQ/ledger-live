import { track } from "@shared/analytics";
import { AppManifest, WalletAPIServer } from "@ledgerhq/live-common/wallet-api/types";
import { getClientHeaders, getInitialURL } from "@ledgerhq/live-common/wallet-api/helpers";
import { isUrlAllowedByManifestDomains } from "@ledgerhq/live-common/wallet-api/manifestDomainUtils";
import { safeGetRefValue } from "@ledgerhq/live-common/wallet-api/react/safeGetRefValue";
import { ExchangeType, type UiHook } from "@ledgerhq/live-common/wallet-api/handlers/types";
import { SetCurrentAccountHistDb } from "@ledgerhq/live-common/wallet-api/react/types";
import { useConfig } from "@ledgerhq/live-common/wallet-api/react/useConfig";
import { useDappSessionUiHook } from "@ledgerhq/live-common/wallet-api/react/useDappSessionUiHook";
import { useWalletAPIServer } from "@ledgerhq/live-common/wallet-api/react/useWalletAPIServer";
import { useCacheBustedLiveApps } from "@ledgerhq/live-common/wallet-api/react/useCacheBustedLiveApps";
import { useDAppManifestCurrencyIds } from "@ledgerhq/live-common/wallet-api/react/useDAppManifestCurrencyIds";
import { useDrawerConfiguration } from "@ledgerhq/live-common/wallet-api/ModularDrawer/useDrawerConfiguration";
import { useDappLogic } from "@ledgerhq/live-common/wallet-api/react/useDappLogic";
import { useDappCurrentAccount } from "@ledgerhq/live-common/wallet-api/react/useDappCurrentAccount";
import type { AccountLike, Operation, Account } from "@ledgerhq/types-live";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import trackingWrapper from "@ledgerhq/live-common/wallet-api/tracking";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useDispatch, useSelector } from "~/context/hooks";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import { updateAccountWithUpdater } from "~/actions/accounts";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { WebViewProps, WebView, WebViewMessageEvent } from "react-native-webview";
import { appVersion } from "LLM/utils/appVersion";
import { useTheme } from "styled-components/native";
import { useNavigation } from "@react-navigation/native";
import { NavigatorName, ScreenName } from "~/const";
import { flattenAccountsSelector } from "../../reducers/accounts";
import { WebviewAPI, WebviewProps, WebviewState } from "./types";
import prepareSignTransaction from "./liveSDKLogic";
import { closePlatformExchange } from "./closePlatformExchange";
import { mevProtectionSelector, trackingEnabledSelector } from "../../reducers/settings";
import { getStoreValue, setStoreValue } from "~/store";
import { userIdSelector } from "@domain/entity-client-identity";
import { sendWalletAPIResponse } from "~/e2e/bridge/client";
import Config from "react-native-config";
import { setOriginFlow } from "~/analytics/originFlow";
import {
  E2E_WEBVIEW_CONSOLE_LOG_TYPE,
  E2E_WEBVIEW_NETWORK_LOG_TYPE,
} from "../../e2e/webviewNetworkLogCapture";
import {
  webviewLogStore,
  type WebviewConsoleLog,
  type WebviewNetworkLog,
} from "../../e2e/webviewLogStore";
import { getTrackingRouteLiveAppSource } from "./analytics";
import {
  reportDomainCheckViolation,
  reportDroppedBridgeMessage,
  reportIfStrictlyDisallowed,
} from "./domainCheckReport";
import { walletSelector } from "~/reducers/wallet";
import {
  CacheMode,
  ShouldStartLoadRequest,
  WebViewOpenWindowEvent,
} from "react-native-webview/lib/WebViewTypes";
import { useCacheBustedLiveAppsDB } from "~/screens/Platform/v2/hooks";
import { useModularDrawerController } from "LLM/features/ModularDrawer";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import type { WalletApiDeviceIntentSignRequest } from "LLM/features/WalletApiSignature/components/TransactionSignatureDrawer";
import type { WalletApiDeviceIntentSignMessageRequest } from "LLM/features/WalletApiSignature/components/MessageSignatureDrawer";
import type { WalletApiDeviceIntentSignRawRequest } from "LLM/features/WalletApiSignature/components/RawTransactionSignatureDrawer";
import { useDeviceIntentSignEnabled } from "LLM/features/WalletApiSignature/hooks/useDeviceIntentSignEnabled";
import { useWalletApiSignatureQueue } from "LLM/features/WalletApiSignature/hooks/useWalletApiSignatureQueue";
import type { DeviceConnectRequest } from "LLM/features/WalletApiDeviceConnect";
import {
  useDeviceConnectQueue,
  useDeviceIntentConnectEnabled,
} from "@features/platform-intent-connect-device/react";
import { handlers as signatureCancelHandlers } from "@features/platform-wallet-api-signature-cancel";
import { AccountPublicKeyUnavailable } from "@ledgerhq/live-common/errors";
import type { BridgeSession } from "@ledgerhq/live-common/wallet-api/bridgeSession";
import {
  isLedgerDeeplink,
  isMainFrameUrlBlocked,
  openWindowExternally,
  shouldStartLoadWithManifestDomains,
} from "./manifestDomainGuard";
import { acceptWebviewMessage, useBridgeAllowedDomains, useWebviewBridgeSession } from "./bridge";
const canActivateDeviceConnect = (request: DeviceConnectRequest) => request.canStart?.() ?? true;

export function useWebView(
  {
    manifest,
    currentAccountHistDb,
    setCurrentAccountHistDb,
    inputs,
    customHandlers,
    onWalletApiTransactionBroadcast,
    onAccountRequestCancel,
    onAccountRequestSuccess,
    manifestDomainCheckEnabled,
  }: Pick<
    WebviewProps,
    | "manifest"
    | "inputs"
    | "customHandlers"
    | "currentAccountHistDb"
    | "setCurrentAccountHistDb"
    | "onWalletApiTransactionBroadcast"
    | "onAccountRequestCancel"
    | "onAccountRequestSuccess"
  > & {
    manifestDomainCheckEnabled?: boolean;
  },
  ref: React.ForwardedRef<WebviewAPI>,
  onStateChange: WebviewProps["onStateChange"],
) {
  const serverRef = useRef<WalletAPIServer | undefined>(undefined);

  useEffect(() => {
    setOriginFlow(manifest.name);
  }, [manifest.name]);

  const tracking = useMemo(
    () =>
      trackingWrapper((eventName: string, properties?: Record<string, unknown> | null) =>
        track(eventName, {
          ...properties,
          flowInitiatedFrom: getTrackingRouteLiveAppSource(),
        }),
      ),
    [],
  );

  const {
    webviewProps,
    webviewRef,
    onShouldStartLoadWithRequest,
    isBlockedByDomainCheck,
    retryAfterDomainCheckBlock,
    mainFrameUrl,
  } = useWebviewState(
    {
      manifest: manifest satisfies AppManifest,
      inputs,
      manifestDomainCheckEnabled,
    },
    ref,
    onStateChange,
    serverRef,
  );

  const accounts = useSelector(flattenAccountsSelector);
  const mevProtected = useSelector(mevProtectionSelector);

  // When the device-intent sign flow is enabled, `transaction.sign`, `transaction.signRaw` and
  // `message.sign` queue their request here instead of navigating, so the Device Intent
  // Executor is mounted as a bottom-sheet drawer floating over the live app, one request at a
  // time.
  const {
    currentSignature,
    enqueueTransactionSignature,
    enqueueRawTransactionSignature,
    enqueueMessageSignature,
    closeCurrentSignature,
    clearSignatures,
    cancelSignatures,
  } = useWalletApiSignatureQueue();
  // A live app cancels the sign requests it tagged with a `requestGroupId`, e.g. Wallet
  // Connect when the dApp they were made for disconnects. Only the device-intent flow queues
  // its requests here, so without it the method is not exposed rather than cancelling nothing.
  const deviceIntentSignEnabled = useDeviceIntentSignEnabled(manifest.id);
  const customHandlersWithSignatureCancel = useMemo(
    () =>
      deviceIntentSignEnabled
        ? { ...signatureCancelHandlers({ cancelSignatures }), ...customHandlers }
        : customHandlers,
    [cancelSignatures, customHandlers, deviceIntentSignEnabled],
  );
  // Set on getPublicKey failure; the consuming component renders it as a native bottom modal.
  const [publicKeyUnavailableError, setPublicKeyUnavailableError] = useState<Error | null>(null);
  const clearPublicKeyUnavailableError = useCallback(() => setPublicKeyUnavailableError(null), []);

  const {
    currentDeviceConnect,
    enqueueDeviceConnect,
    closeCurrentDeviceConnect,
    dismissCurrentDeviceConnect,
    clearDeviceConnectRequests,
  } = useDeviceConnectQueue<DeviceConnectRequest>({
    canActivate: canActivateDeviceConnect,
  });
  // Read by the UI flows that prepare asynchronously, to not open once their session is closed.
  const bridgeSessionRef = useRef<BridgeSession | undefined>(undefined);
  const uiHook = useUiHook({
    manifest,
    bridgeSessionRef,
    onTransactionBroadcast: onWalletApiTransactionBroadcast,
    requestDeviceIntentSign: enqueueTransactionSignature,
    requestDeviceIntentSignRaw: enqueueRawTransactionSignature,
    requestDeviceIntentSignMessage: enqueueMessageSignature,
    enqueueDeviceConnect,
    onPublicKeyUnavailable: setPublicKeyUnavailableError,
    onAccountRequestCancel,
    onAccountRequestSuccess,
  });

  const trackingEnabled = useSelector(trackingEnabledSelector);
  const userId = useGetUserId();
  const config = useConfig({
    appId: manifest.id,
    userId,
    tracking: trackingEnabled,
    wallet,
    mevProtected,
  });

  const webviewHook = useMemo(() => {
    return {
      reload: () => {
        const webview = safeGetRefValue(webviewRef);
        webview.reload();
      },
    };
  }, [webviewRef]);

  // The drawers a Live App opened are closed when its main frame moves to another origin.
  const { closeDrawer: closeModularDrawer, isOpen: isModularDrawerOpen } =
    useModularDrawerController();
  const closeLiveAppDrawers = useCallback(() => {
    clearSignatures();
    clearDeviceConnectRequests();
    setPublicKeyUnavailableError(null);
    if (isModularDrawerOpen) {
      closeModularDrawer();
    }
  }, [clearDeviceConnectRequests, clearSignatures, closeModularDrawer, isModularDrawerOpen]);

  const bridge = useWebviewBridgeSession(webviewRef, mainFrameUrl, closeLiveAppDrawers);
  useLayoutEffect(() => {
    bridgeSessionRef.current = bridge.session;
  }, [bridge.session]);
  const allowedDomains = useBridgeAllowedDomains(manifest.domains, manifestDomainCheckEnabled);

  const walletState = useSelector(walletSelector);

  const { onLoadError, server } = useWalletAPIServer({
    accountNames: walletState.accountNames,
    manifest: manifest satisfies AppManifest,
    accounts,
    tracking,
    config,
    webviewHook,
    uiHook,
    customHandlers: customHandlersWithSignatureCancel,
    bridgeSession: bridge.session,
  });
  const [cacheBustedLiveAppsDb, setCacheBustedLiveAppsDbState, cacheBustedLoaded] =
    useCacheBustedLiveAppsDB();
  const { edit, getLatest } = useCacheBustedLiveApps([
    cacheBustedLiveAppsDb,
    setCacheBustedLiveAppsDbState,
    cacheBustedLoaded,
  ]);

  useEffect(() => {
    serverRef.current = server;

    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [server]);

  // A dapp request opens its UI, and is broadcast, only while the session it came from is open.
  const dappUiHook = useDappSessionUiHook(bridge.session, uiHook);
  const { onDappMessage, noAccounts, isLoadingAccounts } = useDappLogic({
    manifest,
    currentAccountHistDb,
    setCurrentAccountHistDb,
    accounts,
    uiHook: dappUiHook,
    postMessage: bridge.session.send,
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
  const onMessage = useCallback(
    (e: WebViewMessageEvent) => {
      const data = e.nativeEvent?.data;
      if (!data) return;
      reportIfStrictlyDisallowed({
        manifest,
        url: e.nativeEvent.url,
        frameType: "unknown",
        kind: "bridge",
      });

      let msg: { type?: unknown; payload?: unknown } | null | undefined;
      try {
        msg = JSON.parse(data);
      } catch {
        msg = undefined;
      }

      if (Config.DETOX && msg?.type === E2E_WEBVIEW_NETWORK_LOG_TYPE) {
        webviewLogStore.addNetworkLog(msg.payload as WebviewNetworkLog);
        return;
      }
      if (Config.DETOX && msg?.type === E2E_WEBVIEW_CONSOLE_LOG_TYPE) {
        webviewLogStore.addConsoleLog(msg.payload as WebviewConsoleLog);
        return;
      }
      if (Config.MOCK && msg?.type === "e2eTest") {
        sendWalletAPIResponse(msg.payload as Record<string, unknown>);
        return;
      }

      const session = acceptWebviewMessage(e, allowedDomains, accept, sender =>
        reportDroppedBridgeMessage(manifest, sender),
      );
      if (!session) return;

      if (msg?.type === "dapp") {
        const dappMessage = msg;
        session.deliver(() =>
          onDappMessageRef.current(dappMessage as Parameters<typeof onDappMessage>[0]),
        );
      } else {
        session.receive(data);
      }
    },
    [accept, allowedDomains, manifest],
  );

  const onOpenWindow = useCallback(
    (event: WebViewOpenWindowEvent) => {
      openWindowExternally(event.nativeEvent.targetUrl, !!manifestDomainCheckEnabled);
    },
    [manifestDomainCheckEnabled],
  );

  useEffect(() => {
    if (webviewRef && webviewRef.current && manifest.cacheBustingId !== undefined) {
      const latestCacheBustedId = getLatest(manifest.id);
      const init = getLatest("init");
      // checking for init, which is set in INITIAL_PLATFORM_STATE
      // makes sure we're not just getting the default value, undefined
      if (
        init &&
        manifest.cacheBustingId > (latestCacheBustedId || 0) &&
        webviewRef.current.clearCache
      ) {
        // save the latest cacheBustedId to the DiscoverDB
        // to avoid clearingCache everytime this liveApp is loaded
        edit(manifest.id, manifest.cacheBustingId);
        webviewRef.current.clearCache(true);
        webviewRef.current.reload();
      }
    }
  }, [manifest.id, manifest.cacheBustingId, webviewRef, getLatest, edit]);

  // TODO merge with webviewProps in useWebviewState
  const webviewCacheOptions = useMemo(() => {
    if (manifest.nocache) {
      return {
        cacheEnabled: false,
        cacheMode: "LOAD_NO_CACHE" as CacheMode,
        incognito: true,
      };
    } else {
      return {};
    }
  }, [manifest.nocache]);

  return {
    onLoadError,
    onMessage,
    onOpenWindow,
    onShouldStartLoadWithRequest,
    isBlockedByDomainCheck,
    retryAfterDomainCheckBlock,
    webviewCacheOptions,
    webviewProps,
    webviewRef,
    noAccounts,
    isLoadingAccounts,
    currentSignature,
    closeCurrentSignature,
    currentDeviceConnect,
    closeCurrentDeviceConnect,
    dismissCurrentDeviceConnect,
    publicKeyUnavailableError,
    clearPublicKeyUnavailableError,
  };
}

export const initialWebviewState: WebviewState = {
  url: "",
  canGoBack: false,
  canGoForward: false,
  title: "",
  loading: false,
  isAppUnavailable: false,
};

export function useWebviewState(
  params: Pick<WebviewProps, "manifest" | "inputs"> & {
    manifestDomainCheckEnabled?: boolean;
  },
  WebviewAPIRef: React.ForwardedRef<WebviewAPI>,
  onStateChange: WebviewProps["onStateChange"],
  serverRef?: React.RefObject<WalletAPIServer | undefined>,
) {
  const webviewRef = useRef<WebView>(null);
  const { manifest, inputs, manifestDomainCheckEnabled } = params;
  const initialURL = useMemo(
    () => getInitialURL(inputs, manifest, { enforceManifestDomains: manifestDomainCheckEnabled }),
    [manifest, inputs, manifestDomainCheckEnabled],
  );
  const [state, setState] = useState<WebviewState>(initialWebviewState);

  // Mirror desktop's originWhitelist logic: when the flag is on, validate the initial URL
  // against manifest.domains, falling back to manifest.url.
  // When neither passes, webviewSrc is "" — the WebView is not navigated and we derive
  // isBlockedByDomainCheck to push isAppUnavailable directly into state, avoiding any
  // URL load that could crash (e.g. about:blank on iOS).
  const webviewSrc = useMemo(() => {
    if (!manifestDomainCheckEnabled) {
      return initialURL;
    }
    const domains = manifest.domains ?? [];
    if (isUrlAllowedByManifestDomains(initialURL, domains)) {
      return initialURL;
    }
    if (isUrlAllowedByManifestDomains(manifest.url.toString(), domains)) {
      return manifest.url.toString();
    }
    return "";
  }, [initialURL, manifest.domains, manifest.url, manifestDomainCheckEnabled]);

  const isInitialUrlBlocked = manifestDomainCheckEnabled && webviewSrc === "";
  // A main frame committed outside manifest.domains: the WebView is unmounted until a retry.
  const [blockedMainFrameUrl, setBlockedMainFrameUrl] = useState<string>();
  const isBlockedByDomainCheck = isInitialUrlBlocked || blockedMainFrameUrl !== undefined;
  const retryAfterDomainCheckBlock = useCallback(() => setBlockedMainFrameUrl(undefined), []);

  useEffect(() => {
    setURI(webviewSrc);
  }, [webviewSrc]);

  const [currentURI, setURI] = useState(webviewSrc);

  // When blocked, immediately surface isAppUnavailable without waiting for WebView load
  // events (which would hang on an empty URI).
  useEffect(() => {
    if (isInitialUrlBlocked) {
      setState(s => ({ ...s, loading: false, isAppUnavailable: true }));
      reportDomainCheckViolation({
        manifest,
        url: initialURL,
        frameType: "main_frame",
        kind: "navigation",
        outcome: "blocked",
      });
    }
  }, [initialURL, isInitialUrlBlocked, manifest]);
  const { theme } = useTheme();

  const source = useMemo(
    () => {
      const headers = getClientHeaders({
        client: "ledger-live-mobile",
        theme,
      });
      if (manifest.nocache !== undefined) {
        headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
        headers["Pragma"] = "no-cache";
        headers["Expires"] = "0";
      }
      return {
        uri: currentURI,
        headers,
      };
    },
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [currentURI, manifest.id, manifest.nocache],
  );

  useImperativeHandle(
    WebviewAPIRef,
    () => {
      return {
        reload: () => {
          const webview = safeGetRefValue(webviewRef);
          webview.reload();
        },
        goBack: () => {
          const webview = safeGetRefValue(webviewRef);

          webview.goBack();
        },
        goForward: () => {
          const webview = safeGetRefValue(webviewRef);

          webview.goForward();
        },
        loadURL: (url: string): void => {
          if (
            manifestDomainCheckEnabled &&
            !isUrlAllowedByManifestDomains(url, manifest.domains ?? [])
          ) {
            return;
          }
          setURI(url);
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        notify: (method: `event.${string}`, params: any) => {
          serverRef?.current?.sendMessage(method, params);
        },
      };
    },
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [manifest.domains, manifestDomainCheckEnabled],
  );

  const onLoad: Required<WebViewProps>["onLoad"] = useCallback(({ nativeEvent }) => {
    setState(oldState => ({
      title: nativeEvent.title,
      url: nativeEvent.url,
      canGoBack: nativeEvent.canGoBack,
      canGoForward: nativeEvent.canGoForward,
      loading: nativeEvent.loading,
      isAppUnavailable: oldState.isAppUnavailable,
    }));
  }, []);

  const blockMainFrameIfDisallowed = useCallback(
    (url: string) => {
      if (!manifestDomainCheckEnabled || !isMainFrameUrlBlocked(url, manifest.domains ?? [])) {
        return;
      }
      webviewRef.current?.stopLoading();
      setBlockedMainFrameUrl(url);
      reportDomainCheckViolation({
        manifest,
        url,
        frameType: "main_frame",
        kind: "navigation",
        outcome: "blocked",
      });
    },
    [manifest, manifestDomainCheckEnabled],
  );

  const onLoadStart: Required<WebViewProps>["onLoadStart"] = useCallback(
    ({ nativeEvent }) => {
      blockMainFrameIfDisallowed(nativeEvent.url);
      setState(oldState => ({
        title: nativeEvent.title,
        url: nativeEvent.url,
        canGoBack: nativeEvent.canGoBack,
        canGoForward: nativeEvent.canGoForward,
        loading: nativeEvent.loading,
        isAppUnavailable: oldState.isAppUnavailable,
      }));
    },
    [blockMainFrameIfDisallowed],
  );

  const onLoadEnd: Required<WebViewProps>["onLoadEnd"] = useCallback(({ nativeEvent }) => {
    setState(oldState => ({
      title: nativeEvent.title,
      url: nativeEvent.url,
      canGoBack: nativeEvent.canGoBack,
      canGoForward: nativeEvent.canGoForward,
      loading: nativeEvent.loading,
      isAppUnavailable: oldState.isAppUnavailable,
    }));
  }, []);

  const onNavigationStateChange: Required<WebViewProps>["onNavigationStateChange"] = useCallback(
    event => {
      blockMainFrameIfDisallowed(event.url);
      setState(oldState => ({
        title: event.title,
        url: event.url,
        canGoBack: event.canGoBack,
        canGoForward: event.canGoForward,
        loading: event.loading,
        isAppUnavailable: oldState.isAppUnavailable,
      }));
    },
    [blockMainFrameIfDisallowed],
  );

  useEffect(() => {
    if (onStateChange) {
      onStateChange(state);
    }
  }, [state, onStateChange]);

  useEffect(() => {
    reportIfStrictlyDisallowed({
      manifest,
      url: state.url,
      frameType: "main_frame",
      kind: "navigation",
    });
  }, [manifest, state.url]);

  const onShouldStartLoadWithRequest = useCallback(
    (request: ShouldStartLoadRequest): boolean => {
      if (!manifestDomainCheckEnabled) return true;
      if (shouldStartLoadWithManifestDomains(request, manifest.domains ?? [])) return true;
      const isMainFrame = request.isTopFrame !== false;
      // Main-frame Ledger deeplinks are handed to Linking, not blocked.
      if (!(isMainFrame && isLedgerDeeplink(request.url))) {
        reportDomainCheckViolation({
          manifest,
          url: request.url,
          frameType: isMainFrame ? "main_frame" : "sub_frame",
          kind: "navigation",
          outcome: "blocked",
        });
      }
      return false;
    },
    [manifestDomainCheckEnabled, manifest],
  );

  const props: Partial<WebViewProps> = useMemo(
    () => ({
      onLoad,
      onLoadStart,
      onLoadEnd,
      onNavigationStateChange,
      source,
    }),
    [onLoad, onLoadEnd, onLoadStart, onNavigationStateChange, source],
  );

  return {
    webviewProps: props,
    webviewRef,
    onShouldStartLoadWithRequest,
    isBlockedByDomainCheck,
    /** Clears a block on a main frame committed outside manifest.domains: the WebView reloads */
    retryAfterDomainCheckBlock,
    /** Main-frame URL, updated from load start: the bridge session follows its origin */
    mainFrameUrl: state.url,
  };
}

export interface Props {
  manifest: LiveAppManifest;
  onTransactionBroadcast?: () => void;
  onPublicKeyUnavailable?: (error: Error) => void;
  /**
   * Surfaces a pending `transaction.sign` request so the Device Intent Executor can be
   * mounted as a bottom-sheet drawer over the live app (used when the device-intent sign
   * flow is enabled, in place of navigating to a dedicated screen).
   */
  requestDeviceIntentSign: (request: WalletApiDeviceIntentSignRequest) => void;
  /**
   * Same as {@link requestDeviceIntentSign} but for `transaction.signRaw` (and so
   * `bitcoin.signPsbt`), in place of navigating to the SignRawTransaction stack.
   */
  requestDeviceIntentSignRaw: (request: WalletApiDeviceIntentSignRawRequest) => void;
  /**
   * Same as {@link requestDeviceIntentSign} but for `message.sign`, surfacing the request
   * so the Device Intent Executor is mounted as a bottom-sheet drawer instead of navigating
   * to the SignMessage stack.
   */
  requestDeviceIntentSignMessage: (request: WalletApiDeviceIntentSignMessageRequest) => void;
  enqueueDeviceConnect: (request: DeviceConnectRequest) => void;
  onAccountRequestCancel?: () => void;
  onAccountRequestSuccess?: () => void;
  /** Session of the Wallet API server the UI flows are opened for */
  bridgeSessionRef?: React.RefObject<BridgeSession | undefined>;
}

export function useUiHook({
  manifest,
  bridgeSessionRef,
  onTransactionBroadcast,
  onPublicKeyUnavailable,
  requestDeviceIntentSign,
  requestDeviceIntentSignRaw,
  requestDeviceIntentSignMessage,
  enqueueDeviceConnect,
  onAccountRequestCancel,
  onAccountRequestSuccess,
}: Props): UiHook {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  // The device of an exchange belongs to the session that started it: the next origin never gets it.
  const [exchangeDevice, setExchangeDevice] = useState<{
    device: Device;
    session: BridgeSession | undefined;
  }>();
  const { createDrawerConfiguration } = useDrawerConfiguration();
  const { openDrawer: openModularDrawer } = useModularDrawerController();
  const deviceIntentSignEnabled = useDeviceIntentSignEnabled(manifest.id);
  const deviceIntentConnectEnabled = useDeviceIntentConnectEnabled(manifest.id);

  const source = getTrackingRouteLiveAppSource();

  const flow = manifest.name;

  return useMemo(
    () => ({
      "account.request": async ({
        currencyIds,
        onSuccess,
        onCancel,
        areCurrenciesFiltered,
        useCase,
        uiUseCase,
        drawerConfiguration,
      }) => {
        // We agree that for useCase, we should send max 50 currencies if provided else use only useCase (e.g. buy)
        const shouldUseCurrencies =
          (useCase && currencyIds && currencyIds.length <= 50) || !useCase;

        const finalDrawerConfiguration = createDrawerConfiguration(drawerConfiguration, useCase);

        // Closing the drawer of a session that is gone (origin change) must not reach the host,
        // e.g. leave the screen of the Live App.
        const session = bridgeSessionRef?.current;
        setOriginFlow(flow);
        openModularDrawer?.({
          source: source,
          flow: flow,
          enableAccountSelection: true,
          onAccountSelected: (account: AccountLike, parentAccount?: Account | undefined) => {
            if (session && !session.isOpen) return;
            onAccountRequestSuccess?.();
            onSuccess(account, parentAccount);
          },
          onCancel: () => {
            if (session && !session.isOpen) return;
            onCancel?.();
            onAccountRequestCancel?.();
          },
          currencies: areCurrenciesFiltered && shouldUseCurrencies ? currencyIds : undefined,
          areCurrenciesFiltered,
          useCase,
          uiUseCase,
          ...(finalDrawerConfiguration.assets && {
            assetsConfiguration: finalDrawerConfiguration.assets,
          }),
          ...(finalDrawerConfiguration.networks && {
            networksConfiguration: finalDrawerConfiguration.networks,
          }),
        });
      },
      "account.receive": ({
        account,
        parentAccount,
        accountAddress,
        onSuccess,
        onCancel,
        onError,
      }) => {
        navigation.navigate(ScreenName.VerifyAccount, {
          account,
          parentId: parentAccount ? parentAccount.id : undefined,
          onSuccess: () => onSuccess(accountAddress),
          onClose: onCancel,
          onError,
        });
      },
      "account.publicKeyUnavailable": () => {
        onPublicKeyUnavailable?.(new AccountPublicKeyUnavailable());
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
        // When enabled, skip the SignMessage stack and connect to the device directly
        // through the DeviceIntentExecutor, surfaced as a bottom-sheet drawer over the
        // live app (see MessageSignatureDrawer). The message is already prepared
        // upstream, so no in-app recap step is needed.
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

        navigation.navigate(NavigatorName.SignMessage, {
          screen:
            message.standard === "EIP712" ? ScreenName.SignSelectDevice : ScreenName.SignSummary,
          params: {
            message,
            accountId: account.id,
            appName: options?.hwAppId,
            dependencies: options?.dependencies,
            onConfirmationHandler: onSuccess,
            onFailHandler: onError,
          },
          onClose: onCancel,
        });
      },
      "storage.get": async ({ key, storeId }): Promise<string> => {
        const value = await getStoreValue(key, storeId);
        return typeof value === "string" ? value : "";
      },
      "storage.set": ({ key, value, storeId }) => setStoreValue(key, value, storeId),
      "transaction.sign": async ({
        account,
        parentAccount,
        signFlowInfos: { liveTx, canEditFees, hasFeesProvided },
        options,
        requestGroupId,
        onSuccess,
        onError,
      }) => {
        try {
          const session = bridgeSessionRef?.current;
          const tx = await prepareSignTransaction(account, parentAccount, liveTx);
          // The main frame changed origin while the transaction was prepared.
          if (session && !session.isOpen) return;

          if (deviceIntentSignEnabled) {
            requestDeviceIntentSign({
              account,
              parentAccount,
              transaction: tx,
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

          navigation.navigate(NavigatorName.SignTransaction, {
            screen: ScreenName.SignTransactionSummary,
            params: {
              currentNavigation: ScreenName.SignTransactionSummary,
              nextNavigation: ScreenName.SignTransactionSelectDevice,
              transaction: tx,
              accountId: account.id,
              parentId: parentAccount ? parentAccount.id : undefined,
              appName: options?.hwAppId,
              dependencies: options?.dependencies,
              manifestId: manifest.id,
              manifestName: manifest.name,
              onSuccess,
              onError,
            },
            onError,
          });
        } catch (err) {
          onError(err as Error);
        }
      },
      "transaction.signRaw": ({
        account,
        parentAccount,
        transaction,
        broadcast,
        options,
        requestGroupId,
        onSuccess,
        onError,
      }) => {
        // When enabled, sign through the DeviceIntentExecutor surfaced as a bottom-sheet
        // drawer over the live app (see RawTransactionSignatureDrawer).
        if (deviceIntentSignEnabled) {
          requestDeviceIntentSignRaw({
            account,
            parentAccount,
            transaction,
            broadcast,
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

        navigation.navigate(NavigatorName.SignRawTransaction, {
          screen: ScreenName.SignRawTransactionSelectDevice,
          params: {
            transaction,
            accountId: account.id,
            parentId: parentAccount ? parentAccount.id : undefined,
            broadcast,
            appName: options?.hwAppId,
            dependencies: options?.dependencies,
            manifestId: manifest.id,
            manifestName: manifest.name,
            onSuccess,
            onError,
          },
          onError,
        });
      },
      "transaction.broadcast": (_account, _parentAccount, mainAccount, optimisticOperation) => {
        dispatch(
          updateAccountWithUpdater({
            accountId: mainAccount.id,
            updater: account => addPendingOperation(account, optimisticOperation),
          }),
        );
        onTransactionBroadcast?.();
      },
      "device.transport": ({ appName, devices, canStart, onSuccess, onCancel }) => {
        if (deviceIntentConnectEnabled) {
          enqueueDeviceConnect({
            appName,
            devices,
            allowNonOnboardedDevice: true,
            manifestId: manifest.id,
            manifestName: manifest.name,
            canStart,
            onSuccess,
            onCancel,
          });
          return;
        }

        navigation.navigate(ScreenName.DeviceConnect, {
          appName,
          allowNonOnboardedDevice: true,
          onSuccess,
          onClose: onCancel,
        });
      },
      "device.select": ({ appName, devices, canStart, onSuccess, onCancel }) => {
        if (deviceIntentConnectEnabled) {
          enqueueDeviceConnect({
            appName,
            devices,
            allowNonOnboardedDevice: true,
            manifestId: manifest.id,
            manifestName: manifest.name,
            canStart,
            onSuccess,
            onCancel,
          });
          return;
        }

        navigation.navigate(ScreenName.DeviceConnect, {
          appName,
          allowNonOnboardedDevice: true,
          onSuccess,
          onClose: onCancel,
        });
      },
      "exchange.start": ({ exchangeType, onSuccess, onCancel }) => {
        const session = bridgeSessionRef?.current;
        navigation.navigate(NavigatorName.PlatformExchange, {
          screen: ScreenName.PlatformStartExchange,
          params: {
            request: {
              exchangeType: ExchangeType[exchangeType],
            },
            onResult: result => {
              // A late result of a closed session changes neither the device nor the flows of
              // the next origin: its own flow is already gone.
              if (session && !session.isOpen) return;

              if (result.startExchangeError) {
                onCancel(result.startExchangeError.error);
              }

              if (result.startExchangeResult) {
                setExchangeDevice(result.device ? { device: result.device, session } : undefined);
                onSuccess(result.startExchangeResult.nonce);
              }

              closePlatformExchange(navigation);
            },
          },
        });
      },
      "exchange.complete": ({ exchangeParams, onSuccess, onCancel }) => {
        const session = bridgeSessionRef?.current;
        const device =
          exchangeDevice && exchangeDevice.session === session ? exchangeDevice.device : undefined;
        navigation.navigate(NavigatorName.PlatformExchange, {
          screen: ScreenName.PlatformCompleteExchange,
          params: {
            request: {
              exchangeType: exchangeParams.exchangeType,
              provider: exchangeParams.provider,
              exchange: exchangeParams.exchange,
              transaction: exchangeParams.transaction satisfies Transaction,
              binaryPayload: exchangeParams.binaryPayload,
              signature: exchangeParams.signature,
              feesStrategy: exchangeParams.feesStrategy,
            },
            device,
            onResult: (result: { operation?: Operation; error?: Error }) => {
              if (session && !session.isOpen) return;
              if (result.error) {
                onCancel(result.error);
              }
              if (result.operation) {
                onSuccess(result.operation.hash);
              }
              setExchangeDevice(undefined);
              closePlatformExchange(navigation);
            },
          },
        });
      },
    }),
    [
      openModularDrawer,
      source,
      flow,
      navigation,
      exchangeDevice,
      createDrawerConfiguration,
      dispatch,
      onTransactionBroadcast,
      deviceIntentSignEnabled,
      deviceIntentConnectEnabled,
      requestDeviceIntentSign,
      requestDeviceIntentSignRaw,
      requestDeviceIntentSignMessage,
      enqueueDeviceConnect,
      manifest.id,
      manifest.name,
      onAccountRequestCancel,
      onAccountRequestSuccess,
      onPublicKeyUnavailable,
      bridgeSessionRef,
    ],
  );
}

const wallet = {
  name: "ledger-live-mobile",
  version: appVersion,
};

function useGetUserId() {
  const userId = useSelector(userIdSelector);
  return userId.exportUserIdForWalletAPI();
}

export function useSelectAccount({
  manifest,
  setCurrentAccountHistDb,
}: {
  manifest: AppManifest;
  setCurrentAccountHistDb: SetCurrentAccountHistDb;
}) {
  const currencyIds = useDAppManifestCurrencyIds(manifest);
  const { setCurrentAccountHist, setCurrentAccount, currentAccount } = useDappCurrentAccount(
    manifest.id,
    setCurrentAccountHistDb,
  );
  const { openDrawer } = useModularDrawerController();
  // Using a ref because openDrawer's useCallback deps include callbackId
  // from Redux state (which changes every time the drawer opens)
  const openDrawerRef = useRef(openDrawer);
  useEffect(() => {
    openDrawerRef.current = openDrawer;
  }, [openDrawer]);

  const onSelectAccountSuccess = useCallback(
    (account: AccountLike) => {
      setCurrentAccountHist(manifest.id, account);
      setCurrentAccount(account);
    },
    [manifest.id, setCurrentAccountHist, setCurrentAccount],
  );

  const handleAddAccountPress = useCallback(() => {
    openDrawerRef.current({
      currencies: currencyIds,
      areCurrenciesFiltered: true,
      enableAccountSelection: true,
      onAccountSelected: onSelectAccountSuccess,
      flow: manifest.name,
      source: getTrackingRouteLiveAppSource(),
    });
  }, [currencyIds, onSelectAccountSuccess, manifest.name]);

  return {
    handleAddAccountPress,
    currentAccount,
    currencyIds,
    onSelectAccountSuccess,
  };
}
