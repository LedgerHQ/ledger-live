import React, { forwardRef, useState } from "react";
import { appVersion } from "LLM/utils/appVersion";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { WebView as RNWebView } from "react-native-webview";
import Config from "react-native-config";
import { WebviewAPI, WebviewProps } from "./types";
import { useWebView } from "./helpers";
import { NetworkError } from "./NetworkError";
import TransactionSignatureDrawer from "LLM/features/WalletApiSignature/components/TransactionSignatureDrawer";
import MessageSignatureDrawer from "LLM/features/WalletApiSignature/components/MessageSignatureDrawer";
import RawTransactionSignatureDrawer from "LLM/features/WalletApiSignature/components/RawTransactionSignatureDrawer";
import ExchangeDeviceDrawer from "LLM/features/WalletApiExchange/components/ExchangeDeviceDrawer";
import { useDeviceIntentExchangeEnabled } from "LLM/features/WalletApiExchange/hooks/useDeviceIntentExchangeEnabled";
import { INTERNAL_APP_IDS, WC_ID } from "@ledgerhq/live-common/wallet-api/constants";
import { useInternalAppIds } from "@ledgerhq/live-common/hooks/useInternalAppIds";
import { useFeature } from "@features/platform-feature-flags";
import useEnv from "@features/platform-env";
import { getDappInjectedJavaScript } from "./dappInject";
import { DappAccountGate } from "./DappAccountGate";
import { MANIFEST_DOMAIN_CHECK_ORIGIN_WHITELIST } from "./manifestDomainGuard";
import GenericErrorBottomModal from "~/components/GenericErrorBottomModal";
import { E2E_WEBVIEW_NETWORK_CAPTURE_SCRIPT } from "~/e2e/webviewNetworkLogCapture";
import { webviewLogStore } from "~/e2e/webviewLogStore";
import {
  buildWebviewLocalStorageSeedScript,
  webviewLocalStorageSeedStore,
} from "~/e2e/webviewLocalStorageSeed";
import {
  WEBVIEW_ANALYTICS_CAPTURE_SCRIPT,
  composeInjectedJavaScript,
} from "~/analytics/webviewAnalyticsCapture";

const APPLICATION_NAME = `ledgerlivemobile/${appVersion} llm-${Platform.OS}/${appVersion}`;

export const WalletAPIWebview = forwardRef<WebviewAPI, WebviewProps>(
  (
    {
      manifest,
      currentAccountHistDb,
      setCurrentAccountHistDb,
      currentAccountHistDbLoaded,
      inputs = {},
      customHandlers,
      onWalletApiTransactionBroadcast,
      onAccountRequestCancel,
      onAccountRequestSuccess,
      onStateChange,
      allowsBackForwardNavigationGestures = true,
      hideKeyboardAccessoryView = false,
      onScroll,
      Loader = DefaultLoader,
    },
    ref,
  ) => {
    const manifestDomainCheckEnabled = useFeature("llmWebviewManifestDomainCheck")?.enabled;
    const deviceIntentExchangeEnabled = useDeviceIntentExchangeEnabled(manifest.id);
    const analyticsConsoleEnabled = Boolean(useEnv("ANALYTICS_CONSOLE"));

    const {
      onMessage,
      onLoadError,
      onOpenWindow,
      onShouldStartLoadWithRequest,
      isBlockedByDomainCheck,
      retryAfterDomainCheckBlock,
      webviewProps,
      webviewRef,
      webviewCacheOptions,
      noAccounts,
      isLoadingAccounts,
      currentSignature,
      closeCurrentSignature,
      publicKeyUnavailableError,
      clearPublicKeyUnavailableError,
    } = useWebView(
      {
        manifest,
        inputs,
        customHandlers,
        currentAccountHistDb,
        setCurrentAccountHistDb,
        onWalletApiTransactionBroadcast,
        onAccountRequestCancel,
        onAccountRequestSuccess,
        manifestDomainCheckEnabled,
      },
      ref,
      onStateChange,
    );
    const [error, setError] = useState(false);

    const reloadWebView = () => {
      setError(false);
      webviewRef.current?.reload();
    };

    const internalAppIds = useInternalAppIds() || INTERNAL_APP_IDS;

    const javaScriptCanOpenWindowsAutomatically =
      internalAppIds.includes(manifest.id) || manifest.id === WC_ID;

    if (!!manifest.dapp && noAccounts && setCurrentAccountHistDb) {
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

    if (isBlockedByDomainCheck) {
      return <NetworkError handleTryAgain={retryAfterDomainCheckBlock} />;
    }

    return (
      <>
        <RNWebView
          ref={webviewRef}
          onScroll={onScroll}
          decelerationRate={Platform.OS === "ios" ? "normal" : 0.998}
          startInLoadingState={true}
          showsHorizontalScrollIndicator={false}
          allowsBackForwardNavigationGestures={allowsBackForwardNavigationGestures}
          hideKeyboardAccessoryView={hideKeyboardAccessoryView}
          showsVerticalScrollIndicator={false}
          renderLoading={Loader}
          originWhitelist={
            manifestDomainCheckEnabled ? MANIFEST_DOMAIN_CHECK_ORIGIN_WHITELIST : manifest.domains
          }
          onShouldStartLoadWithRequest={
            manifestDomainCheckEnabled ? onShouldStartLoadWithRequest : undefined
          }
          allowsInlineMediaPlayback
          onMessage={onMessage}
          onError={(event: { nativeEvent?: { description?: string; code?: number } }) => {
            if (Config.DETOX) {
              const desc = event?.nativeEvent?.description;
              const code = event?.nativeEvent?.code;
              webviewLogStore.addLoadError({
                timestamp: new Date().toISOString(),
                source: "WalletAPIWebview",
                message: desc ?? "WebView onError fired",
                details: `manifestId=${manifest.id} url=${manifest.url}${code != null ? ` code=${code}` : ""}`,
              });
            }
            onLoadError();
            setError(true);
          }}
          onOpenWindow={onOpenWindow}
          overScrollMode="content"
          bounces={false}
          mediaPlaybackRequiresUserAction={false}
          automaticallyAdjustContentInsets={false}
          scrollEnabled={true}
          style={[styles.webview, { display: error ? "none" : "flex" }]}
          renderError={() => <NetworkError handleTryAgain={reloadWebView} />}
          testID="wallet-api-webview"
          applicationNameForUserAgent={APPLICATION_NAME}
          webviewDebuggingEnabled={__DEV__ || !!Config.E2E}
          allowsUnsecureHttps={__DEV__ && !!Config.IGNORE_CERTIFICATE_ERRORS}
          javaScriptCanOpenWindowsAutomatically={javaScriptCanOpenWindowsAutomatically}
          injectedJavaScriptBeforeContentLoaded={composeInjectedJavaScript(
            getDappInjectedJavaScript(manifest.dapp?.provider),
            analyticsConsoleEnabled ? WEBVIEW_ANALYTICS_CAPTURE_SCRIPT : undefined,
            Config.DETOX
              ? buildWebviewLocalStorageSeedScript(webviewLocalStorageSeedStore.get())
              : undefined,
          )}
          injectedJavaScript={Config.DETOX ? E2E_WEBVIEW_NETWORK_CAPTURE_SCRIPT : undefined}
          {...webviewProps}
          {...webviewCacheOptions}
        />
        {currentSignature?.type === "transaction" && (
          <TransactionSignatureDrawer
            key={currentSignature.id}
            request={currentSignature.request}
            onClose={closeCurrentSignature}
          />
        )}
        {currentSignature?.type === "rawTransaction" && (
          <RawTransactionSignatureDrawer
            key={currentSignature.id}
            request={currentSignature.request}
            onClose={closeCurrentSignature}
          />
        )}
        {currentSignature?.type === "message" && (
          <MessageSignatureDrawer
            key={currentSignature.id}
            request={currentSignature.request}
            onClose={closeCurrentSignature}
          />
        )}
        {deviceIntentExchangeEnabled && <ExchangeDeviceDrawer manifestId={manifest.id} />}
        <GenericErrorBottomModal
          error={publicKeyUnavailableError}
          onClose={clearPublicKeyUnavailableError}
        />
      </>
    );
  },
);

WalletAPIWebview.displayName = "WalletAPIWebview";

function DefaultLoader() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="small" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    flexDirection: "column",
    alignItems: "center",
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
  },
  webview: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "transparent",
  },
});
