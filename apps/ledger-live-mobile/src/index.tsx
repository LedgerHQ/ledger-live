import "LLM/utils/logStartup/beforeJSImports";
import "LLM/utils/logStartup/claimProcessStartTime";
require("./promise-polyfill");
import "./polyfill";
import "./live-common-setup";
import "./utils/tanstack-setup";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import React, { Component, useMemo, useEffect, useRef } from "react";
import { StyleSheet, LogBox, Appearance, AppState, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { I18nextProvider } from "react-i18next";
import { I18nProvider } from "@shared/i18n";
import Transport from "@ledgerhq/hw-transport";
import { log } from "@ledgerhq/logs";
import { checkLibs } from "@ledgerhq/live-common/sanityChecks";
import "./config/configInit";
import "./config/bridge-setup";
import "./analytics/registerTransactionObserver";
import "./datadogObservers";
import Config from "react-native-config";
import useEnv from "@features/platform-env";
import { AppAvailability } from "@features/flow-app-availability";
import { init } from "~/e2e/bridge/client";
import logger from "./logger";
import { BridgeSyncProvider } from "~/bridge/BridgeSyncContext";
import {
  trackingEnabledSelector,
  reportErrorsEnabledSelector,
  isOnboardingFlowSelector,
  isMockServerEnabledSelector,
  isPostOnboardingFlowSelector,
} from "~/reducers/settings";
import { accountsSelector } from "~/reducers/accounts";
import { rebootIdSelector } from "~/reducers/appstate";
import LocaleProvider, { i18n } from "~/context/Locale";
import LedgerStoreProvider from "~/context/LedgerStore";
import { useSelector, useDispatch } from "~/context/hooks";
import { store } from "~/state-manager/configureStore";
import LoadingApp from "~/components/LoadingApp";
import StyledStatusBar from "~/components/StyledStatusBar";
import { AnalyticsConsole } from "@features/flow-settings-debug";
import { getIsTracking } from "~/analytics";
import { subscribeWebviewAnalyticsEvents } from "~/analytics/webviewAnalyticsCapture";
import DebugTheme from "~/components/DebugTheme";
import SyncNewAccounts from "~/bridge/SyncNewAccounts";
import SegmentSetup from "~/analytics/SegmentSetup";
import EvmAddressBookSetup from "~/components/EvmAddressBookSetup";
import TronAddressBookSetup from "~/components/TronAddressBookSetup";
import { MarketWidgetSettingsSync } from "~/components/MarketWidgetSettingsSync";
import { MarketWidgetInstallTracking } from "~/components/MarketWidgetInstallTracking";
import HookNotifications from "~/notifications/HookNotifications";
import RootNavigator from "~/components/RootNavigator";
import SetEnvsFromSettings from "~/components/SetEnvsFromSettings";
import ExperimentalHeader from "LLM/features/Settings/screens/Experimental/ExperimentalHeader";
import Modals from "~/screens/Modals";
import NavBarColorHandler from "~/components/NavBarColorHandler";
import { TermsAndConditionMigrateLegacyData } from "~/logic/terms";
import { BrazeContentCardsProvider } from "LLM/features/DynamicContent/components/BrazeContentCardsProvider";
import { ModalSystemPrimer } from "LLM/components/ModalSystemPrimer";
import { JsThreadMonitor } from "LLM/components/JsThreadMonitor";
import { MockServerOverlay } from "LLM/features/MockServer";
import PlatformAppProviderWrapper from "./PlatformAppProviderWrapper";

import { DeeplinksProvider } from "~/navigation/DeeplinksProvider";
import StyleProvider from "./StyleProvider";

import { setOsTheme, setIsOnboardingFlow, setIsPostOnboardingFlow } from "~/actions/settings";
import TransactionsAlerts from "~/components/TransactionsAlerts";
import {
  useFetchCurrencyAll,
  useFetchCurrencyFrom,
} from "@ledgerhq/live-common/exchange/swap/hooks/index";
import useAccountsWithFundsListener from "@ledgerhq/live-common/hooks/useAccountsWithFundsListener";
import { useTrackFundsReceived } from "LLM/features/Analytics/hooks/useTrackFundsReceived";
import { updateIdentify } from "./analytics";
import { useFeature } from "@features/platform-feature-flags";
import { setAnalyticsFeatureFlagMethod } from "~/analytics/segment";
import { getVersionedRedirects } from "LLM/hooks/useStake/useVersionedStakePrograms";
import { selectFeature, type FeatureId } from "@shared/feature-flags";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import {
  installBorrowLifecycleHost,
  installEarnLifecycleHost,
} from "@ledgerhq/transaction-observability";
import {
  coinObservabilityConfigFor,
  setCoinObservabilityConfigReader,
} from "@features/platform-coin-observability";
import { useSettings } from "~/hooks";
import AppProviders from "./AppProviders";
import { useAutoDismissPostOnboardingEntryPoint } from "@ledgerhq/live-common/postOnboarding/hooks/index";
import QueuedBottomSheetsProvider from "LLM/components/QueuedDrawer/QueuedBottomSheetsProvider";
import { registerTransports } from "~/services/registerTransports";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-mobile";
import { WaitForAppReady } from "LLM/contexts/WaitForAppReady";
import AppVersionBlocker from "LLM/features/AppBlockers/components/AppVersionBlocker";
import { logStartupEvent } from "LLM/utils/logStartupTime";
import {
  TrackingConsent,
  DatadogProvider,
  DdSdkReactNative,
  PropagatorType,
} from "@datadog/mobile-react-native";
import type { AutoInstrumentationConfiguration } from "@datadog/mobile-react-native";
import {
  customActionEventMapper,
  customErrorEventMapper,
  customLogEventMapper,
  customResourceEventMapper,
  initializeDatadogProvider,
  stopDatadogRecording,
} from "./datadog";
import { datadogIdSelector, isDummyDatadogId } from "@domain/entity-client-identity";
import { FIRST_PARTY_MAIN_HOST_DOMAIN } from "./utils/constants";
import { ConfigureDBSaveEffects } from "./components/DBSave";
import HookDevTools from "./devTools/useDevTools";
import { setSolanaTxcEnabled } from "@ledgerhq/live-common/families/solana/setup";
import { setCosmosLdmkEnabled } from "@ledgerhq/live-common/families/cosmos/setup";
import { LinkingProviderWrapper } from "~/components/LinkingProviderWrapper";
import { setPolkadotLdmkEnabled } from "@ledgerhq/live-common/families/polkadot/setup";
import { setXrpLdmkEnabled } from "@ledgerhq/live-common/families/xrp/setup";
import { setTronLdmkEnabled } from "@ledgerhq/live-common/families/tron/setup";
import { resolveSuiTransport, setSuiTransport } from "@ledgerhq/live-common/families/sui/setup";
import useCheckAccountWithFunds from "./logic/postOnboarding/useCheckAccountWithFunds";
import { useAutoFinishPostOnboarding } from "LLM/features/PostOnboarding/hooks/useAutoFinishPostOnboarding";
logStartupEvent("After js imports");

if (Config.DISABLE_YELLOW_BOX) {
  LogBox.ignoreAllLogs();
}

checkLibs({
  React,
  log,
  Transport,
});

// Analytics resolves feature flags from the Redux slice at event time. The cast adapts the concrete
// `selectFeature` reader to the method's generic `<T>(key: T) => Features[T]` signature.
setAnalyticsFeatureFlagMethod(
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  ((key: FeatureId) => selectFeature(store.getState(), key) ?? null) as Parameters<
    typeof setAnalyticsFeatureFlagMethod
  >[0],
);
store.subscribe(
  installEarnLifecycleHost({
    platform: "mobile",
    readEnabled: () =>
      selectFeature(store.getState(), "earnTxLifecycleMonitoring")?.enabled ?? false,
    readStakePrograms: () => selectFeature(store.getState(), "stakePrograms"),
    resolveVersionedRedirects: getVersionedRedirects,
    readAppVersion: () => LiveConfig.instance.appVersion || "0.0.0",
    readManifestId: () => {
      const earnFlag = selectFeature(store.getState(), "ptxEarnLiveApp");
      return earnFlag?.enabled
        ? earnFlag.params?.manifest_id
        : process.env.DEFAULT_EARN_MANIFEST_ID;
    },
    apiBaseUrl: Config.EARN_API_BASE_URL,
  }),
);
store.subscribe(
  installBorrowLifecycleHost({
    platform: "mobile",
    readEnabled: () =>
      selectFeature(store.getState(), "borrowTxLifecycleMonitoring")?.enabled ?? false,
    readManifestId: () => selectFeature(store.getState(), "ptxBorrowLiveApp")?.params?.manifest_id,
    apiBaseUrl: Config.BORROW_API_BASE_URL,
  }),
);
setCoinObservabilityConfigReader(() => {
  const state = store.getState();
  return coinObservabilityConfigFor({
    consentGranted: reportErrorsEnabledSelector(state),
    datadogEnabled: selectFeature(state, "llmDatadog")?.enabled ?? false,
    coinObservability: selectFeature(state, "coinObservability"),
  });
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

function App() {
  logStartupEvent("App render");
  const accounts = useSelector(accountsSelector);
  const datadogFF = useFeature("llmDatadog");
  const providerNumber = useEnv("FORCE_PROVIDER");
  const baseSocketUrl = useEnv("BASE_SOCKET_URL");
  const isOnboardingFlow = useSelector(isOnboardingFlowSelector);
  const isPostOnboardingFlow = useSelector(isPostOnboardingFlowSelector);
  const initiatedIsOnboardingFlow = useRef<boolean>(isOnboardingFlow);
  const initiatedIsPostOnboardingFlow = useRef<boolean>(isPostOnboardingFlow);
  const dmk = useDeviceManagementKit();
  const dispatch = useDispatch();
  const isTrackingEnabled = useSelector(trackingEnabledSelector);
  const automaticBugReportingEnabled = useSelector(reportErrorsEnabledSelector);
  const datadogId = useSelector(datadogIdSelector);
  const ldmkSolanaSignerIsTxcActiveFeatureFlag = useFeature("ldmkSolanaSignerIsTxcActive");
  const ldmkCosmosSignerFeatureFlag = useFeature("ldmkCosmosSigner");
  const ldmkPolkadotSignerFeatureFlag = useFeature("ldmkPolkadotSigner");
  const ldmkXrpSignerFeatureFlag = useFeature("ldmkXrpSigner");
  const ldmkTronSignerFeatureFlag = useFeature("ldmkTronSigner");
  const suiTransportFeatureFlag = useFeature("suiTransport");
  const datadogAutoInstrumentation: AutoInstrumentationConfiguration = useMemo(
    () => ({
      rumConfiguration: {
        trackErrors: datadogFF?.params?.trackErrors ?? false,
        trackInteractions: datadogFF?.params?.trackInteractions ?? false,
        useAccessibilityLabel: datadogFF?.params?.useAccessibilityLabel ?? false,
        trackResources: datadogFF?.params?.trackResources ?? false,
        errorEventMapper: customErrorEventMapper(!automaticBugReportingEnabled),
        actionEventMapper: customActionEventMapper,
        resourceEventMapper: customResourceEventMapper,
        firstPartyHosts: [
          {
            match: FIRST_PARTY_MAIN_HOST_DOMAIN,
            propagatorTypes: [PropagatorType.DATADOG, PropagatorType.TRACECONTEXT],
          },
        ],
      },
      logsConfiguration: {
        logEventMapper: customLogEventMapper,
      },
    }),
    [datadogFF?.params, automaticBugReportingEnabled],
  );

  useEffect(() => {
    if (typeof ldmkSolanaSignerIsTxcActiveFeatureFlag?.enabled === "boolean") {
      setSolanaTxcEnabled(ldmkSolanaSignerIsTxcActiveFeatureFlag?.enabled);
    }
  }, [ldmkSolanaSignerIsTxcActiveFeatureFlag]);

  useEffect(() => {
    if (typeof ldmkCosmosSignerFeatureFlag?.enabled === "boolean") {
      setCosmosLdmkEnabled(ldmkCosmosSignerFeatureFlag.enabled);
    }
  }, [ldmkCosmosSignerFeatureFlag]);

  useEffect(() => {
    if (typeof ldmkPolkadotSignerFeatureFlag?.enabled === "boolean") {
      setPolkadotLdmkEnabled(ldmkPolkadotSignerFeatureFlag.enabled);
    }
  }, [ldmkPolkadotSignerFeatureFlag]);

  useEffect(() => {
    if (typeof ldmkXrpSignerFeatureFlag?.enabled === "boolean") {
      setXrpLdmkEnabled(ldmkXrpSignerFeatureFlag.enabled);
    }
  }, [ldmkXrpSignerFeatureFlag]);

  useEffect(() => {
    if (typeof ldmkTronSignerFeatureFlag?.enabled === "boolean") {
      setTronLdmkEnabled(ldmkTronSignerFeatureFlag.enabled);
    }
  }, [ldmkTronSignerFeatureFlag]);

  useEffect(() => {
    setSuiTransport(resolveSuiTransport(suiTransportFeatureFlag));
  }, [suiTransportFeatureFlag]);

  useEffect(() => {
    if (providerNumber) {
      dmk?.setProvider(providerNumber);
    }
    // setting provider only at initialisation
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [dmk, providerNumber]);

  useEffect(() => {
    if (baseSocketUrl) {
      dmk?.setWebSocketUrl(baseSocketUrl);
    }
  }, [dmk, baseSocketUrl]);

  useEffect(
    () =>
      registerTransports({
        isMockServerEnabled: () => isMockServerEnabledSelector(store.getState()),
      }),
    [],
  );

  useEffect(() => {
    /*
    / To capture all tracking events under the same flow we have these states set
    / and to prevent the flow state leaking we reset them here
    */
    if (initiatedIsOnboardingFlow.current) {
      dispatch(setIsOnboardingFlow(false));
    }
    if (initiatedIsPostOnboardingFlow.current) {
      dispatch(setIsPostOnboardingFlow(false));
    }
  }, [dispatch]);

  useEffect(() => {
    if (!datadogFF?.enabled) {
      stopDatadogRecording();
      return;
    }
    const setUserEquipmentId = () => {
      if (isDummyDatadogId(datadogId)) return;
      DdSdkReactNative.setUserInfo({
        id: datadogId.exportDatadogIdForRumUser(),
      });
    };
    initializeDatadogProvider(
      {
        ...datadogFF?.params,
        ...(Config.FORCE_DATADOG_SAMPLE_RATE_100 ? { sessionSamplingRate: 100 } : {}),
      },
      isTrackingEnabled ? TrackingConsent.GRANTED : TrackingConsent.NOT_GRANTED,
    )
      .then(setUserEquipmentId)
      .catch(e => {
        console.error("Datadog initialization failed", e);
      });
    return stopDatadogRecording;
  }, [datadogFF?.params, datadogFF?.enabled, isTrackingEnabled, datadogId]);

  const checkAccountsWithFunds = useCheckAccountWithFunds();

  useAccountsWithFundsListener(accounts, updateIdentify, checkAccountsWithFunds);
  useTrackFundsReceived();
  useFetchCurrencyAll();
  useFetchCurrencyFrom();
  useAutoDismissPostOnboardingEntryPoint();
  useAutoFinishPostOnboarding();

  return (
    <>
      <ConfigureDBSaveEffects />
      <SyncNewAccounts priority={5} />
      <TransactionsAlerts />
      {datadogFF?.enabled ? (
        <DatadogProvider configuration={datadogAutoInstrumentation}>
          <AppView />
        </DatadogProvider>
      ) : (
        <AppView />
      )}

      <AnalyticsConsoleHost />
      <MockServerOverlay />

      <DebugTheme />
      <JsThreadMonitor />
      <Modals />
    </>
  );
}

function AnalyticsConsoleHost() {
  const analyticsConsoleActive = useEnv("ANALYTICS_CONSOLE");
  // Select primitives: getIsTracking returns a new object on every call.
  const trackingEnabled = useSelector(state => getIsTracking(state).enabled);
  const trackingDisabledReason = useSelector(state => {
    const status = getIsTracking(state);
    return status.enabled ? undefined : status.reason;
  });

  if (!analyticsConsoleActive) return null;

  return (
    <AnalyticsConsole
      subscribeWalletAppEvents={subscribeWebviewAnalyticsEvents}
      trackingEnabled={trackingEnabled}
      trackingDisabledReason={trackingDisabledReason}
    />
  );
}

/**
 * AppView is used to wrap the experimental header and the root navigator.
 * Both the experimental header and the root navigator must be taken into
 * account when calculating screen offsets or insets (e.g. KeyboardView or
 * SafeAreaView).
 */
function AppView() {
  // TODO: Normally, we should use a SafeAreaView as root view to avoid
  // importing it everywhere and recalculating the insets.
  return (
    <View
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        height: "100%",
      }}
    >
      <ExperimentalHeader />
      <View style={{ flex: 1 }}>
        <RootNavigator />
      </View>
    </View>
  );
}

function RebootProvider({ children }: { children: React.ReactNode }) {
  const rebootId = useSelector(rebootIdSelector);
  return <React.Fragment key={rebootId}>{children}</React.Fragment>;
}

const StylesProvider = ({ children }: { children: React.ReactNode }) => {
  const { osTheme, resolvedTheme } = useSettings();
  const dispatch = useDispatch();
  const hasCheckedOnMountRef = useRef(false);
  const osThemeRef = useRef(osTheme);

  // Keep osThemeRef in sync with Redux state
  osThemeRef.current = osTheme;

  useEffect(() => {
    const compareOsTheme = () => {
      const currentOsTheme = Appearance.getColorScheme();
      // Only dispatch if the OS theme is different from what's stored in Redux
      if (currentOsTheme && osThemeRef.current !== currentOsTheme) {
        dispatch(setOsTheme(currentOsTheme === "unspecified" ? null : currentOsTheme));
      }
    };

    // Check on mount only once
    if (!hasCheckedOnMountRef.current) {
      hasCheckedOnMountRef.current = true;
      compareOsTheme();
    }

    const osThemeChangeHandler = (nextAppState: string) => {
      if (nextAppState === "active") {
        compareOsTheme();
      }
    };

    const sub = AppState.addEventListener("change", osThemeChangeHandler);
    return () => sub.remove();
  }, [dispatch]);

  return (
    <StyleProvider selectedPalette={resolvedTheme}>
      <DeeplinksProvider resolvedTheme={resolvedTheme}>{children}</DeeplinksProvider>
    </StyleProvider>
  );
};

export default class Root extends Component {
  componentDidCatch(e: Error) {
    logger.critical(e);
    throw e;
  }

  onInitFinished = () => {
    if (Config.E2E || Config.DETOX) {
      init();
    }
  };

  render() {
    logStartupEvent("Root render");
    return (
      <LedgerStoreProvider onInitFinished={this.onInitFinished} store={store}>
        {({ ready, currencyInitialized }) =>
          ready ? (
            <RebootProvider>
              <SetEnvsFromSettings />
              {currencyInitialized && <MarketWidgetSettingsSync />}
              <SegmentSetup />
              {currencyInitialized && <MarketWidgetInstallTracking />}
              <EvmAddressBookSetup />
              <TronAddressBookSetup />
              <BrazeContentCardsProvider>
                <HookNotifications />
                <HookDevTools />
                <TermsAndConditionMigrateLegacyData />
                <QueuedBottomSheetsProvider>
                  {/* Two providers, one instance: `I18nextProvider` serves the app's own
                    react-i18next call sites, `I18nProvider` serves `features/*` and `domain/*`
                    through `@shared/i18n`. */}
                  <LinkingProviderWrapper>
                    <I18nextProvider i18n={i18n}>
                      <I18nProvider i18n={i18n}>
                        <LocaleProvider>
                          <PlatformAppProviderWrapper>
                            <SafeAreaProvider>
                              <ModalSystemPrimer />
                              <StylesProvider>
                                <StyledStatusBar />
                                <NavBarColorHandler />
                                <GestureHandlerRootView style={styles.root}>
                                  <WaitForAppReady currencyInitialized={currencyInitialized}>
                                    <AppProviders>
                                      <AppAvailability>
                                        <AppVersionBlocker>
                                          <BridgeSyncProvider>
                                            <App />
                                          </BridgeSyncProvider>
                                        </AppVersionBlocker>
                                      </AppAvailability>
                                    </AppProviders>
                                  </WaitForAppReady>
                                </GestureHandlerRootView>
                              </StylesProvider>
                            </SafeAreaProvider>
                          </PlatformAppProviderWrapper>
                        </LocaleProvider>
                      </I18nProvider>
                    </I18nextProvider>
                  </LinkingProviderWrapper>
                </QueuedBottomSheetsProvider>
              </BrazeContentCardsProvider>
            </RebootProvider>
          ) : (
            <LoadingApp />
          )
        }
      </LedgerStoreProvider>
    );
  }
}
