import React, { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { useSelector } from "LLD/hooks/redux";
import { Store } from "redux";
import { HashRouter as Router } from "react-router";
import { DeviceManagementKitProvider } from "@ledgerhq/live-dmk-desktop";
import { useFeature } from "@features/platform-feature-flags";
import "./global.css";
import "tippy.js/dist/tippy.css";
import "tippy.js/animations/shift-away.css";
import "tippy.js/animations/shift-toward.css";
import "tippy.js/dist/svg-arrow.css";
import { State } from "~/renderer/reducers";
import StyleProvider from "~/renderer/styles/StyleProvider";
import { UpdaterProvider } from "~/renderer/components/Updater/UpdaterContext";
import ThrowBlock from "~/renderer/components/ThrowBlock";
import LiveStyleSheetManager from "~/renderer/styles/LiveStyleSheetManager";
import DrawerProvider from "~/renderer/drawers/Provider";
import Default from "./Default";
import { ServiceStatusProviderWrapper } from "~/renderer/components/ServiceStatusProviderWrapper";
import { PlatformAppProviderWrapper } from "~/renderer/components/PlatformAppProviderWrapper";
import { ToastProvider } from "@ledgerhq/live-common/notifications/ToastProvider/index";
import { themeSelector } from "./actions/general";
import { ConnectEnvsToDatadog } from "~/renderer/components/ConnectEnvsToDatadog";
import { DatadogRouteViews } from "~/datadog/DatadogRouteViews";
import PostOnboardingProviderWrapped from "~/renderer/components/PostOnboardingHub/logic/PostOnboardingProviderWrapped";
import { BrazeProvider } from "LLD/features/DynamicContent/components/BrazeProvider";
import { useResetTimeRangeOnGraphRework } from "LLD/hooks/useResetTimeRangeOnGraphRework";
import { useWindowBackgroundColor } from "~/renderer/hooks/useWindowBackgroundColor";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { AppDataStorageProvider } from "~/renderer/hooks/storage-provider/useAppDataStorage";
import { allowDebugReactQuerySelector } from "./reducers/settings";
import { ThemeProvider } from "@ledgerhq/lumen-ui-react";
import { I18nextProvider } from "react-i18next";
import { I18nProvider } from "@shared/i18n";
import i18n from "~/renderer/i18n/init";
import { setZcashShieldedEnabled } from "@ledgerhq/live-common/families/zcash/setup";
import { LinkingProviderWrapper } from "~/renderer/components/LinkingProviderWrapper";
import { MockServerDeviceWindow } from "LLD/components/MockServerDeviceWindow";
import { FamilyAppEffects } from "LLD/components/FamilyAppEffects";
import { DesktopAssetsTableProvider } from "LLD/components/AssetsTableProvider";
import { DevToolsWindow } from "LLD/features/DevTools/components/DevToolsWindow";

const reloadApp = (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "r") {
    window.api?.reloadRenderer();
  }
};

type Props = {
  store: Store<State>;
};

const queryClient = new QueryClient();

const InnerApp = () => {
  const [reloadEnabled, setReloadEnabled] = useState(true);

  useResetTimeRangeOnGraphRework();

  useEffect(() => {
    const reload = (e: KeyboardEvent) => {
      if (reloadEnabled) {
        reloadApp(e);
      }
    };
    window.addEventListener("keydown", reload);
    return () => window.removeEventListener("keydown", reload);
  }, [reloadEnabled]);

  const selectedPalette = useSelector(themeSelector) || "light";
  useWindowBackgroundColor(selectedPalette);
  const zcashShielded = useFeature("zcashShielded");

  // Mirror the `zcashShielded` feature flag: neither a coin module nor the bridge
  // router can read React feature flags, and the developer drawer's override never
  // reaches the remote config, so what was resolved here is handed over. Flag ON
  // serves Zcash accounts with the standalone @ledgerhq/coin-zcash module, where
  // every send -- transparent t→t included -- is built and signed as a PCZT; OFF
  // keeps coin-bitcoin's Zcash chain-adapter on its legacy transparent path.
  useEffect(() => {
    setZcashShieldedEnabled(zcashShielded?.enabled ?? false);
  }, [zcashShielded?.enabled]);

  return (
    <BrazeProvider>
      <StyleProvider selectedPalette={selectedPalette}>
        <ThemeProvider colorScheme={selectedPalette}>
          <ThrowBlock
            onError={() => {
              if (!__DEV__) {
                setReloadEnabled(false);
              }
            }}
          >
            <ConnectEnvsToDatadog />
            <UpdaterProvider>
              <AppDataStorageProvider>
                <DeviceManagementKitProvider>
                  <ToastProvider>
                    <ServiceStatusProviderWrapper>
                      <Router>
                        <DatadogRouteViews />
                        <PostOnboardingProviderWrapped>
                          <PlatformAppProviderWrapper>
                            <DrawerProvider>
                              <QueryClientProvider client={queryClient}>
                                <Default />
                                <MockServerDeviceWindow />
                                <FamilyAppEffects />
                                <DevToolsWindow />
                                <ReactQueryDevtoolsProvider />
                              </QueryClientProvider>
                            </DrawerProvider>
                          </PlatformAppProviderWrapper>
                        </PostOnboardingProviderWrapped>
                      </Router>
                    </ServiceStatusProviderWrapper>
                  </ToastProvider>
                </DeviceManagementKitProvider>
              </AppDataStorageProvider>
            </UpdaterProvider>
          </ThrowBlock>
        </ThemeProvider>
      </StyleProvider>
    </BrazeProvider>
  );
};

const App = ({ store }: Props) => {
  return (
    <LiveStyleSheetManager>
      {/* Two providers, one instance: `I18nextProvider` serves the app's own react-i18next call
          sites, `I18nProvider` serves `features/*` and `domain/*` through `@shared/i18n`. */}
      <I18nextProvider i18n={i18n}>
        <I18nProvider i18n={i18n}>
          <Provider store={store}>
            <DesktopAssetsTableProvider>
              <LinkingProviderWrapper>
                <InnerApp />
              </LinkingProviderWrapper>
            </DesktopAssetsTableProvider>
          </Provider>
        </I18nProvider>
      </I18nextProvider>
    </LiveStyleSheetManager>
  );
};

const ReactQueryDevtoolsProvider = () => {
  const allowDebugReactQuery = useSelector(allowDebugReactQuerySelector);
  if (!allowDebugReactQuery) return null;
  return <ReactQueryDevtools initialIsOpen={false} />;
};

export default App;
