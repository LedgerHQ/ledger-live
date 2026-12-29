import type { WalletApiAccountId } from "@ledgerhq/types-live";
import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { useSelector } from "~/context/hooks";
import storage from "LLM/storage";
import semver from "semver";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import {
  useRemoteLiveAppContext,
  useRemoteLiveAppManifest,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";

import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import { useProviderInterstitalEnabled } from "@ledgerhq/live-common/hooks/useShowProviderLoadingTransition";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "styled-components/native";
import { Flex } from "@ledgerhq/native-ui";
import InfiniteLoader from "~/components/InfiniteLoader";
import GenericErrorView from "~/components/GenericErrorView";
import { BackConfig, WebPTXPlayer } from "~/components/WebPTXPlayer";
import { PtxNavigatorParamList } from "~/components/RootNavigator/types/PtxNavigator";
import { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { flattenAccountsSelector } from "~/reducers/accounts";
import { useInternalAppIds } from "@ledgerhq/live-common/hooks/useInternalAppIds";
import { INTERNAL_APP_IDS, WALLET_API_VERSION } from "@ledgerhq/live-common/wallet-api/constants";
import useEnv from "@features/platform-env";
import { counterValueCurrencySelector, discreetModeSelector } from "~/reducers/settings";
import { useSettings } from "~/hooks";
import { ProviderInterstitial } from "LLM/components/ProviderInterstitial";
import SafeAreaView from "~/components/SafeAreaView";

export type Props = StackNavigatorProps<
  PtxNavigatorParamList,
  ScreenName.ExchangeBuy | ScreenName.ExchangeSell | ScreenName.Card
> & {
  config?: BackConfig;
};

type ExchangeBuyParams = NonNullable<PtxNavigatorParamList[ScreenName.ExchangeBuy]>;

type PtxInputs = Omit<
  ExchangeBuyParams,
  | "platform"
  | "account"
  | "defaultAccountId"
  | "parentId"
  | "returnToPreviousScreenOnClose"
  | "goBackOnAccountRequestCancel"
> & { account?: WalletApiAccountId };

const appManifestNotFoundError = new Error("App not found"); // FIXME move this elsewhere.

export function PtxScreen({ route, config }: Props) {
  const flattenedAccounts = useSelector(flattenAccountsSelector);
  const devMode = useEnv("MANAGER_DEV_MODE").toString();
  const { theme } = useTheme();
  const platform = route.params?.platform;
  const goBackOnAccountRequestCancel = (
    route.params as { goBackOnAccountRequestCancel?: boolean } | undefined
  )?.goBackOnAccountRequestCancel;
  const navigation = useNavigation();
  const shouldGoBackRef = useRef(!!goBackOnAccountRequestCancel);
  const onAccountRequestCancel = useCallback(() => {
    if (shouldGoBackRef.current && navigation.canGoBack()) navigation.goBack();
  }, [navigation]);
  const onAccountRequestSuccess = useCallback(() => {
    shouldGoBackRef.current = false;
  }, []);
  const searchParams = route.path
    ? new URL("ledgerlive://" + route.path).searchParams
    : new URLSearchParams();
  const localManifest = useLocalLiveAppManifest(platform);
  const remoteManifest = useRemoteLiveAppManifest(platform);
  const { state: remoteLiveAppState } = useRemoteLiveAppContext();
  const { language, locale } = useSettings();
  const { ticker: currencyTicker } = useSelector(counterValueCurrencySelector);
  const manifest = localManifest || remoteManifest;
  const internalAppIds = useInternalAppIds() || INTERNAL_APP_IDS;
  const discreetMode = useSelector(discreetModeSelector);

  const providerInterstitialEnabled = useProviderInterstitalEnabled({
    manifest,
  });

  const apiVersion = manifest?.apiVersion;
  // The live app only knows Wallet API account ids, so app account ids must not reach it.
  const customParams = useMemo((): PtxInputs => {
    const {
      platform: _platform,
      account: accountId,
      defaultAccountId: _defaultAccountId,
      parentId: _parentId,
      returnToPreviousScreenOnClose: _returnToPreviousScreenOnClose,
      goBackOnAccountRequestCancel: _goBackOnAccountRequestCancel,
      goToURL,
      ...rest
    }: ExchangeBuyParams = route.params || {};
    const inputs = { ...rest, goToURL: goToURL && decodeURIComponent(goToURL) };

    // Token account ids only resolve in the flattened accounts. Deeplinks may name the account
    // by its Wallet API id instead.
    const account = flattenedAccounts.find(
      a => a.id === accountId || getWalletApiIdFromAccountId(a.id) === accountId,
    );
    const isWalletApiManifest = !!apiVersion && semver.satisfies(WALLET_API_VERSION, apiVersion);

    if (!account || !isWalletApiManifest) return inputs;

    return { ...inputs, account: getWalletApiIdFromAccountId(account.id) };
  }, [flattenedAccounts, apiVersion, route.params]);

  /**
   * Given the user is on an internal app (webview url is owned by LL) we must reset the session
   * to ensure the context is reset. last-screen is used to give an external app's webview context
   * of the last screen the user was on before navigating to the external app screen.
   */
  useEffect(
    () => {
      (async () => {
        if (manifest?.id && internalAppIds.includes(manifest.id)) {
          await storage.delete(["last-screen", "manifest-id", "flow-name"]);
        }
      })();
    },
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const {
    softExit,
    account: _account,
    defaultAccountId: _defaultAccountId,
    ...searchInput
  } = Object.fromEntries(searchParams.entries());

  return manifest ? (
    <SafeAreaView edges={["bottom"]} isFlex>
      <TrackScreen category="Platform" name="App" />
      <WebPTXPlayer
        manifest={manifest}
        inputs={{
          theme,
          lang: language,
          locale,
          currencyTicker,
          devMode,
          discreetMode: discreetMode ? "true" : "false",
          ...(localManifest?.providerTestBaseUrl && {
            providerTestBaseUrl: localManifest?.providerTestBaseUrl,
          }),
          ...(localManifest?.providerTestId && {
            providerTestId: localManifest?.providerTestId,
          }),
          ...customParams,
          ...searchInput,
        }}
        config={config}
        softExit={softExit === "true"}
        onAccountRequestCancel={goBackOnAccountRequestCancel ? onAccountRequestCancel : undefined}
        onAccountRequestSuccess={goBackOnAccountRequestCancel ? onAccountRequestSuccess : undefined}
        Interstitial={providerInterstitialEnabled ? ProviderInterstitial : undefined}
      />
    </SafeAreaView>
  ) : (
    <Flex flex={1} p={10} justifyContent="center" alignItems="center">
      {remoteLiveAppState.isLoading ? (
        <InfiniteLoader />
      ) : (
        <GenericErrorView error={appManifestNotFoundError} />
      )}
    </Flex>
  );
}
