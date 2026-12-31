import { useDebounce } from "@ledgerhq/live-common/hooks/useDebounce";
import { useRemoteLiveAppManifest } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import React from "react";
import { useSelector } from "LLD/hooks/redux";
import { useDeviceIntentExchangeAssignment } from "LLD/features/WalletApiExchange/hooks/useDeviceIntentExchangeEnabled";
import { useDeviceIntentSignAssignment } from "LLD/features/WalletApiSignature/hooks/useDeviceIntentSignEnabled";
import { useNavigate, useLocation } from "react-router";
import Card from "~/renderer/components/Box/Card";
import { WebviewProps } from "~/renderer/components/Web3AppWebview/types";
import WebPlatformPlayer from "~/renderer/components/WebPlatformPlayer";
import useTheme from "~/renderer/hooks/useTheme";
import { counterValueCurrencySelector, languageSelector } from "~/renderer/reducers/settings";
import logger from "~/renderer/logger";
import { UnableToLoadSwapLiveError } from "~/renderer/screens/exchange/Swap2/Form/SwapWebViewDemo3";

const DEFAULT_SWAP_APP_ID = "swapWeb";

const Swap = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locale = useSelector(languageSelector);
  const fiatCurrency = useSelector(counterValueCurrencySelector);
  const localManifest = useLocalLiveAppManifest(DEFAULT_SWAP_APP_ID);
  const remoteManifest = useRemoteLiveAppManifest(DEFAULT_SWAP_APP_ID);
  const manifest = localManifest || remoteManifest;
  const manifestId = manifest?.id ?? DEFAULT_SWAP_APP_ID;
  const deviceIntentSign = useDeviceIntentSignAssignment(manifestId);
  const deviceIntentExchange = useDeviceIntentExchangeAssignment(manifestId);
  const themeType = useTheme().theme;
  const params = location.state || {};

  const handleCrash = useDebounce(() => {
    console.log("[swap web player] Unable to load live app", {
      shouldGoBack: true,
    });
    logger.critical(
      new UnableToLoadSwapLiveError(
        "Failed to load swap live app using WebPlatformPlayer in SwapWeb",
      ),
    );
    navigate(-1);
  }, 500);

  const onStateChange: WebviewProps["onStateChange"] = state => {
    console.log("[swap web player] state changed", {
      loading: state.loading,
      isAppUnavailable: state.isAppUnavailable,
    });
    if (!state.loading && state.isAppUnavailable) {
      handleCrash?.();
    }
  };

  return (
    // TODO: Remove @ts-ignore after Card component be compatible with TS
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    <Card grow style={{ overflow: "hidden" }} data-testid="swap-app-container">
      {manifest ? (
        <WebPlatformPlayer
          config={{
            topBarConfig: {
              shouldDisplayName: false,
              shouldDisplayInfo: false,
              shouldDisplayClose: false,
              shouldDisplayNavigation: false,
            },
          }}
          manifest={manifest}
          inputs={{
            theme: themeType,
            lang: locale,
            currencyTicker: fiatCurrency.ticker,
            lldWalletApiDeviceIntentSignVariant: deviceIntentSign.variantId,
            lldWalletApiDeviceIntentSignEnabled: deviceIntentSign.active ? "true" : "false",
            ...params,
            lldWalletApiDeviceIntentExchangeVariant: deviceIntentExchange.variantId,
            lldWalletApiDeviceIntentExchangeEnabled: deviceIntentExchange.active ? "true" : "false",
          }}
          onStateChange={onStateChange}
        />
      ) : null}
    </Card>
  );
};

export default Swap;
