import {
  type RefObject,
  type ForwardedRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { resolveInitialURL } from "@ledgerhq/live-common/wallet-api/helpers";
import { isUrlAllowedByManifestDomains } from "@ledgerhq/live-common/wallet-api/manifestDomainUtils";
import {
  UNRESTRICTED_ORIGINS,
  serializeAllowedOrigins,
  serializeDomainCheckReport,
} from "~/bridge/webviewAllowedOrigins";
import { serializeWebviewPolicy, type WebviewPolicy } from "~/bridge/webviewPolicy";
import { SetCurrentAccountHistDb } from "@ledgerhq/live-common/wallet-api/react/types";
import { useDAppManifestCurrencyIds } from "@ledgerhq/live-common/wallet-api/react/useDAppManifestCurrencyIds";
import { WalletAPIServer } from "@ledgerhq/live-common/wallet-api/types";
import { track } from "@shared/analytics";
import { setDrawer } from "~/renderer/drawers/Provider";
import {
  reportBlockedInitialLoad,
  reportGoToURLFallback,
  reportRejectedLoadURL,
} from "./domainCheckReport";
import { WebviewAPI, WebviewState, WebviewTag } from "./types";
import { useDappCurrentAccount } from "@ledgerhq/live-common/wallet-api/react/useDappCurrentAccount";
import { AccountLike, NonAccountString } from "@ledgerhq/types-live";
import { useDispatch } from "LLD/hooks/redux";
import { setFlowValue, setSourceValue } from "~/renderer/reducers/modularDialog";
import { useOpenAssetAndAccount } from "LLD/features/ModularDialog/hooks/useOpenAssetAndAccount";
import { getTrackingRouteLiveAppSource } from "./analytics";

export const initialWebviewState: WebviewState = {
  url: "",
  canGoBack: false,
  canGoForward: false,
  title: "",
  loading: false,
  isAppUnavailable: false,
};

type UseWebviewStateParams = {
  manifest: LiveAppManifest;
  inputs?: Record<string, NonAccountString | boolean | undefined>;
  /**
   * When true, the main process only lets the main frame load origins from manifest.domains,
   * and loadURL rejects other URLs (lldWebviewManifestDomainCheck)
   */
  manifestDomainCheckEnabled?: boolean;
  webviewPolicy?: WebviewPolicy;
};

type WebviewPartition = {
  partition?: string;
};

/**
 * Electron drops a `<webview>`'s guest as soon as the element leaves the DOM, and every
 * guest-forwarded method then throws "The WebView must be attached to the DOM and the
 * dom-ready event emitted before this method can be called." A holder of the ref (a top
 * bar button, the network error retry, the wallet-api reload hook) can still reach the
 * node during a teardown race, so probe liveness with `getWebContentsId` — the cheapest
 * forwarded call — and let callers no-op instead of throwing.
 */
export function getAttachedWebview(ref: RefObject<WebviewTag | null>): WebviewTag | null {
  const webview = ref.current;
  if (!webview) {
    return null;
  }

  try {
    webview.getWebContentsId();
  } catch {
    return null;
  }

  return webview;
}

type UseWebviewStateReturn = {
  webviewState: WebviewState;
  webviewProps: {
    src: string;
    /** Carries the allowed origins, the domain check report and the webview policy to main */
    webpreferences: string;
  };
  webviewRef: RefObject<WebviewTag | null>;
  setWebviewRef: (node: WebviewTag) => () => void;
  webviewPartition: WebviewPartition;
  handleRefresh: () => void;
};

export function useWebviewState(
  params: UseWebviewStateParams,
  webviewAPIRef: ForwardedRef<WebviewAPI>,
  serverRef?: RefObject<WalletAPIServer | undefined>,
): UseWebviewStateReturn {
  const webviewRef = useRef<WebviewTag>(null);
  const { manifest, inputs, manifestDomainCheckEnabled, webviewPolicy } = params;
  const { url: initialURL, rejectedGoToURL } = useMemo(
    () =>
      resolveInitialURL(inputs, manifest, { enforceManifestDomains: manifestDomainCheckEnabled }),
    [manifest, inputs, manifestDomainCheckEnabled],
  );

  // Mirror mobile's originWhitelist: if the feature flag is on, only load URLs that pass
  // the manifest.domains whitelist. Fall back to manifest.url if initialURL is rejected,
  // and to about:blank if neither is allowed (e.g. domains: []).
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
    return "about:blank";
  }, [initialURL, manifest.domains, manifest.url, manifestDomainCheckEnabled]);

  const [state, setState] = useState<WebviewState>(initialWebviewState);

  useImperativeHandle(webviewAPIRef, () => {
    return {
      reload: () => {
        getAttachedWebview(webviewRef)?.reload();
      },
      goBack: () => {
        getAttachedWebview(webviewRef)?.goBack();
      },
      goForward: () => {
        getAttachedWebview(webviewRef)?.goForward();
      },
      openDevTools: () => {
        getAttachedWebview(webviewRef)?.openDevTools();
      },
      loadURL: (url: string): Promise<void> => {
        if (
          manifestDomainCheckEnabled &&
          !isUrlAllowedByManifestDomains(url, manifest.domains ?? [])
        ) {
          reportRejectedLoadURL(manifest.id, url);
          return Promise.reject(new Error("URL not allowed by manifest domains"));
        }
        const webview = getAttachedWebview(webviewRef);
        if (!webview) {
          // Callers fall back to router navigation when the webview cannot be driven.
          return Promise.reject(new Error("Webview is not attached"));
        }

        return webview.loadURL(url);
      },
      clearHistory: () => {
        getAttachedWebview(webviewRef)?.clearHistory();
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      notify: (method: `event.${string}`, params: any) => {
        serverRef?.current?.sendMessage(method, params);
      },
    };
  }, [manifest.id, manifest.domains, manifestDomainCheckEnabled, serverRef]);

  // Track the actual webview DOM node via a callback ref. Unlike a plain ref,
  // a state update re-triggers the listener-attach effect exactly when the
  // <webview> element mounts/unmounts, avoiding a race where the node appears
  // after a one-shot "mounted" latch has already settled.
  const [webviewNode, setWebviewNode] = useState<WebviewTag | null>(null);
  const setWebviewRef = useCallback((node: WebviewTag) => {
    webviewRef.current = node;
    setWebviewNode(node);
    return () => {
      webviewRef.current = null;
      setWebviewNode(null);
    };
  }, []);

  const handlePageTitleUpdated = useCallback((event: Electron.PageTitleUpdatedEvent) => {
    setState(oldState => ({
      ...oldState,
      title: event.title,
    }));
  }, []);

  const handleDidNavigateInPage = useCallback(
    (event: Electron.DidNavigateInPageEvent) => {
      const webview = webviewRef.current;

      if (!webview || !event.isMainFrame) {
        return;
      }

      setState(oldState => ({
        ...oldState,
        url: event.url,
        canGoBack: webview.canGoBack(),
        canGoForward: webview.canGoForward(),
      }));
    },
    [webviewRef],
  );

  const handleDidNavigate = useCallback(
    (event: Electron.DidNavigateEvent) => {
      const webview = webviewRef.current;

      if (!webview) {
        return;
      }

      setState(oldState => ({
        ...oldState,
        url: event.url,
        canGoBack: webview.canGoBack(),
        canGoForward: webview.canGoForward(),
      }));
    },
    [webviewRef],
  );

  const isBlockedByDomainCheck = manifestDomainCheckEnabled && webviewSrc === "about:blank";

  useEffect(() => {
    if (isBlockedByDomainCheck) reportBlockedInitialLoad(manifest, initialURL);
  }, [isBlockedByDomainCheck, manifest, initialURL]);

  useEffect(() => {
    if (rejectedGoToURL !== undefined) reportGoToURLFallback(manifest.id, rejectedGoToURL);
  }, [manifest.id, rejectedGoToURL]);

  const handleDidStartLoading = useCallback(() => {
    setState(oldState => ({
      ...oldState,
      loading: true,
      // When the webview is intentionally pointed at about:blank due to domain
      // restrictions, preserve isAppUnavailable so the blocked-app UI is not
      // cleared by the loading event that about:blank itself triggers.
      isAppUnavailable: isBlockedByDomainCheck ?? false,
    }));
  }, [isBlockedByDomainCheck]);

  const handleDidStopLoading = useCallback(() => {
    setState(oldState => ({
      ...oldState,
      loading: false,
    }));
  }, []);

  const handleDomReady = useCallback(() => {
    const webview = webviewRef.current;
    if (!webview) {
      return;
    }

    setState(oldState => ({
      url: webview.getURL(),
      canGoBack: webview.canGoBack(),
      canGoForward: webview.canGoForward(),
      title: webview.getTitle(),
      loading: webview.isLoading(),
      isAppUnavailable: oldState.isAppUnavailable,
    }));
  }, [webviewRef]);

  const handleFailLoad = useCallback((errorEvent: Electron.DidFailLoadEvent) => {
    const { errorCode, validatedURL, isMainFrame } = errorEvent;

    // ERR_ABORTED (-3) means the navigation was cancelled (e.g. user closed the drawer
    // before the webview finished loading). This is intentional — not an error.
    if (errorCode === -3) return;

    const fullURL = new URL(validatedURL);
    const errorInfo = {
      errorCode,
      url: fullURL.hostname,
    };
    console.warn("Web3AppWebview load failed:", { ...errorInfo, isMainFrame });
    track("useWebviewState", errorInfo);

    if (isMainFrame) {
      setState(oldState => ({
        ...oldState,
        loading: false,
        isAppUnavailable: true,
      }));
    }
  }, []);

  const handleCrashed = useCallback(() => {
    setState(oldState => ({
      ...oldState,
      loading: false,
      isAppUnavailable: true,
    }));
  }, []);

  const handleRefresh = useCallback(() => {
    getAttachedWebview(webviewRef)?.reload();
  }, [webviewRef]);

  useEffect(() => {
    const webview = webviewNode;

    if (!webview) {
      return;
    }

    webview.addEventListener("page-title-updated", handlePageTitleUpdated);
    webview.addEventListener("did-navigate", handleDidNavigate);
    webview.addEventListener("did-navigate-in-page", handleDidNavigateInPage);
    webview.addEventListener("did-start-loading", handleDidStartLoading);
    webview.addEventListener("did-stop-loading", handleDidStopLoading);
    webview.addEventListener("dom-ready", handleDomReady);
    webview.addEventListener("did-fail-load", handleFailLoad);
    webview.addEventListener("render-process-gone", handleCrashed);

    return () => {
      webview.removeEventListener("page-title-updated", handlePageTitleUpdated);
      webview.removeEventListener("did-navigate", handleDidNavigate);
      webview.removeEventListener("did-navigate-in-page", handleDidNavigateInPage);
      webview.removeEventListener("did-start-loading", handleDidStartLoading);
      webview.removeEventListener("did-stop-loading", handleDidStopLoading);
      webview.removeEventListener("dom-ready", handleDomReady);
      webview.removeEventListener("did-fail-load", handleFailLoad);
      webview.removeEventListener("render-process-gone", handleCrashed);
    };
  }, [
    handleDidNavigate,
    handleDidNavigateInPage,
    handleDidStartLoading,
    handleDidStopLoading,
    handlePageTitleUpdated,
    handleDomReady,
    handleFailLoad,
    handleCrashed,
    webviewNode,
  ]);

  const webpreferences = useMemo(
    () =>
      [
        serializeAllowedOrigins(
          manifestDomainCheckEnabled ? (manifest.domains ?? []) : UNRESTRICTED_ORIGINS,
        ),
        serializeDomainCheckReport({ manifestId: manifest.id, domains: manifest.domains ?? [] }),
        ...(webviewPolicy ? [serializeWebviewPolicy(webviewPolicy)] : []),
      ].join(","),
    [manifest.domains, manifest.id, manifestDomainCheckEnabled, webviewPolicy],
  );

  const props = {
    src: webviewSrc,
    webpreferences,
  };

  const webviewPartition = useMemo(() => {
    const _webviewPartition: WebviewPartition = {};
    if (manifest.cacheBustingId !== undefined) {
      // webview data will persist across LL app reloads
      // when changing cacheBustingId, the partition will change and the webview's cache will be reset
      // NOTE: setting partition to "temp-no-cache" (anything that's not starting with "persist")
      // means that the webview will not persist data across LL app reloads
      const idSlug = manifest.id.replace(/[^a-zA-Z0-9]/g, "");
      _webviewPartition.partition = `persist:${idSlug}-${manifest.cacheBustingId}`;
    }
    return _webviewPartition;
  }, [manifest]);

  return {
    webviewState: state,
    webviewProps: props,
    webviewRef,
    setWebviewRef,
    webviewPartition,
    handleRefresh,
  };
}

export function useSelectAccount({
  manifest,
  setCurrentAccountHistDb,
}: {
  manifest: LiveAppManifest;
  setCurrentAccountHistDb?: SetCurrentAccountHistDb;
}) {
  const currencyIds = useDAppManifestCurrencyIds(manifest);
  const { setCurrentAccountHist, setCurrentAccount, currentAccount } = useDappCurrentAccount(
    manifest.id,
    setCurrentAccountHistDb,
  );

  const onSuccess = useCallback(
    (account: AccountLike) => {
      setDrawer();
      setCurrentAccountHist(manifest.id, account);
      setCurrentAccount(account);
    },
    [manifest.id, setCurrentAccountHist, setCurrentAccount],
  );

  const onCancel = useCallback(() => {
    setDrawer();
  }, []);

  const flow = manifest.name;

  const dispatch = useDispatch();

  const { openAssetAndAccount } = useOpenAssetAndAccount();

  const onSelectAccount = useCallback(() => {
    const source = getTrackingRouteLiveAppSource();

    dispatch(setFlowValue(flow));
    dispatch(setSourceValue(source));

    openAssetAndAccount({
      currencies: currencyIds,
      onSuccess,
      onCancel,
      areCurrenciesFiltered: true,
    });
  }, [dispatch, flow, openAssetAndAccount, currencyIds, onSuccess, onCancel]);

  return { onSelectAccount, currentAccount };
}
