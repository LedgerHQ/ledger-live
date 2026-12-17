import React, { useEffect, lazy, Suspense } from "react";
import styled, { useTheme } from "styled-components";
import { Navigate, Route, Routes, useNavigate, useLocation, useParams } from "react-router";
import { useSelector } from "LLD/hooks/redux";
import TrackAppStart from "~/renderer/components/TrackAppStart";
import { LiveApp } from "~/renderer/screens/platform";
import { BridgeSyncProvider } from "~/renderer/bridge/BridgeSyncContext";
import { WalletSyncProvider } from "LLD/features/WalletSync/components/WalletSyncContext";
import { SyncNewAccounts } from "~/renderer/bridge/SyncNewAccounts";
import { cn } from "LLD/utils/cn";
import { useListenToHidDevices } from "./hooks/useListenToHidDevices";
import ExportLogsButton from "~/renderer/components/ExportLogsButton";
import Idler from "~/renderer/components/Idler";
import { AppLockGate } from "LLD/features/AppLock";
import AppRegionDrag from "~/renderer/components/AppRegionDrag";
import IsNewVersion from "~/renderer/components/IsNewVersion";
import IsSystemLanguageAvailable from "~/renderer/components/IsSystemLanguageAvailable";
import IsTermOfUseUpdated from "./components/IsTermOfUseUpdated";
import KeyboardContent from "~/renderer/components/KeyboardContent";
import SideBar from "LLD/components/SideBar";
import TriggerAppReady from "~/renderer/components/TriggerAppReady";
import ContextMenuWrapper from "~/renderer/components/ContextMenu/ContextMenuWrapper";
import DebugUpdater from "~/renderer/components/debug/DebugUpdater";
import { isRouteAllowedBeforeOnboarding } from "LLD/utils/isRouteAllowedBeforeOnboarding";
import { useOpensDeviceOnboarding } from "LLD/features/DeviceOnboarding/entry";
import { RecoverRestoreRoutes } from "LLD/features/DeviceOnboarding/components/RecoverRestoreRoutes";
import DebugFirmwareUpdater from "~/renderer/components/debug/DebugFirmwareUpdater";
import Page from "LLD/components/Page";
import NightlyLayer from "LLD/components/NightlyLayer";
import { isFullscreenOverlayRoute, isWallet40Page } from "LLD/components/Page/utils";
import { useIsAccountDetailPage } from "LLD/features/AccountDetail/hooks/useIsAccountDetailPage";
import { useIsNewSettingsPage } from "LLD/features/Settings/hooks/useIsNewSettingsPage";
import { useNewSettingsIdentify } from "LLD/features/Settings/hooks/useNewSettingsIdentify";
import { AnalyticsConsole } from "@features/flow-settings-debug";
import { webview } from "~/renderer/bridge";
import ThemeConsole from "~/renderer/components/ThemeConsole";
import DebugMock from "~/renderer/components/debug/DebugMock";
import { DisableTransactionBroadcastWarning } from "~/renderer/components/debug/DisableTransactionBroadcastWarning";
import { DebugWrapper } from "~/renderer/components/debug/shared";
import useDeeplink from "~/renderer/hooks/useDeeplinking";
import useUSBTroubleshooting from "~/renderer/hooks/useUSBTroubleshooting";
import ModalsLayer from "./ModalsLayer";
import { AppToaster } from "LLD/components/AppToaster";
import Drawer from "~/renderer/drawers/Drawer";
import { updateIdentify } from "./analytics/segment";
import { useFeature, FeatureToggle } from "@features/platform-feature-flags";
import {
  useFetchCurrencyAll,
  useFetchCurrencyFrom,
} from "@ledgerhq/live-common/exchange/swap/hooks/index";
import { Flex } from "@ledgerhq/react-ui";
import { Spinner } from "@ledgerhq/lumen-ui-react";
import useAccountsWithFundsListener from "@ledgerhq/live-common/hooks/useAccountsWithFundsListener";
import { useTrackFundsReceived } from "LLD/features/Analytics/hooks/useTrackFundsReceived";
import { accountsSelector } from "./reducers/accounts";
import { useRecoverRestoreOnboarding } from "~/renderer/hooks/useRecoverRestoreOnboarding";
import { hasCompletedOnboardingSelector, areSettingsLoaded } from "~/renderer/reducers/settings";
import { useAutoDismissPostOnboardingEntryPoint } from "@ledgerhq/live-common/postOnboarding/hooks/index";
import useEnv from "@features/platform-env";
import { useEnforceSupportedLanguage } from "./hooks/useEnforceSupportedLanguage";
import { useSuppressQ2TourForNewUsers } from "LLD/features/Q2Tour/hooks/useSuppressQ2TourForNewUsers";
import { useSuppressQ3TourForNewUsers } from "LLD/features/Q3Tour/hooks/useSuppressQ3TourForNewUsers";
import { useClearOsUpdatesOnDeviceChange } from "LLD/features/OsUpdate/hooks/useClearOsUpdatesOnDeviceChange";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { AppAvailability } from "@features/flow-app-availability";
import { LiftSplashOnAppAvailability } from "LLD/features/AppBlockers/components/LiftSplashOnAppAvailability";
import { AppVersionBlocker } from "LLD/features/AppBlockers/components/AppVersionBlocker";
import { setSolanaTxcEnabled } from "@ledgerhq/live-common/families/solana/setup";
import { setCosmosLdmkEnabled } from "@ledgerhq/live-common/families/cosmos/setup";
import { setPolkadotLdmkEnabled } from "@ledgerhq/live-common/families/polkadot/setup";
import { setXrpLdmkEnabled } from "@ledgerhq/live-common/families/xrp/setup";
import { setTronLdmkEnabled } from "@ledgerhq/live-common/families/tron/setup";
import { resolveSuiTransport, setSuiTransport } from "@ledgerhq/live-common/families/sui/setup";
import { themeSelector } from "./actions/general";
import useCheckAccountWithFunds from "./components/PostOnboardingHub/logic/useCheckAccountWithFunds";
import GlobalDialogs from "LLD/features/GlobalDialogs";
import { RecoverRouteGuard } from "LLD/features/LargeScreenUpsell/RecoverTriggerModal/RecoverRouteGuard";
import GenericAwarenessModalAppStart from "LLD/features/GenericAwarenessModal/GenericAwarenessModalAppStart";
import GlobalDrawers from "LLD/features/GlobalDrawers";
import { useShouldShowDeferredModals } from "~/renderer/hooks/useShouldShowDeferredModals";
import {
  getPageBackground,
  BACKGROUND_SIZE,
  preloadBackgrounds,
} from "LLD/components/Page/backgrounds";
import { SettingsRoute } from "LLD/features/Settings";
import { SETTINGS_ROUTE_PATH } from "LLD/features/Settings/routes";
const PlatformCatalog = lazy(() => import("~/renderer/screens/platform"));
const PortfolioPage = lazy(() => import("LLD/features/Portfolio/screens/PortfolioPage"));
const Settings = lazy(() => import("~/renderer/screens/settings"));
const DevToolsScreen = lazy(() => import("LLD/features/DevTools/screens/DevToolsScreen"));
const Card = lazy(() => import("~/renderer/screens/card"));
const Manager = lazy(() => import("~/renderer/screens/manager"));
const Exchange = lazy(() => import("~/renderer/screens/exchange"));
const Earn = lazy(() => import("~/renderer/screens/earn"));
const Bank = lazy(() => import("~/renderer/screens/bank"));
const SwapWeb = lazy(() => import("~/renderer/screens/swapWeb"));
const Swap2 = lazy(() => import("~/renderer/screens/exchange/Swap2"));
const Perps = lazy(() => import("LLD/features/Perps"));
const Borrow = lazy(() => import("LLD/features/Borrow"));
const Predictions = lazy(() => import("LLD/features/Predictions"));
const AgentIntent = lazy(() =>
  import("LLD/features/AgentIntent").then(module => ({
    default: module.AgentIntentPlaceholderScreen,
  })),
);
const Market = lazy(() => import("LLD/features/Market"));

const WelcomeScreenSettings = lazy(
  () => import("~/renderer/screens/settings/WelcomeScreenSettings"),
);
const SyncOnboarding = lazy(() => import("./components/SyncOnboarding"));
const RecoverPlayer = lazy(() => import("~/renderer/screens/recover/Player"));

const RecoverRestore = lazy(() => import("~/renderer/components/RecoverRestore"));
const loadOnboarding = () => import("~/renderer/components/Onboarding");
const Onboarding = lazy(loadOnboarding);
const PostOnboardingScreen = lazy(() => import("~/renderer/components/PostOnboardingScreen"));
const USBTroubleshooting = lazy(() => import("~/renderer/screens/USBTroubleshooting"));
const AssetDetails = lazy(() => import("LLD/features/AssetDetail"));
const AccountDetailRoute = lazy(() => import("LLD/features/AccountDetail/AccountDetailRoute"));
const Analytics = lazy(() => import("LLD/features/Analytics"));
const CryptoAddresses = lazy(() => import("LLD/features/CryptoAddresses"));
const CryptoAssets = lazy(() => import("LLD/features/CryptoAddresses/CryptoAssets"));
const CardW40 = lazy(() => import("LLD/features/Card"));
const PayTab = lazy(() => import("LLD/features/PayTab"));
const History = lazy(() => import("LLD/features/History"));
const Contacts = lazy(() => import("LLD/features/Contacts"));

const LoaderWrapper = styled.div`
  padding: 24px;
  align-self: center;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: auto;
`;

const OnboardingFallback = () => <div className="size-full bg-canvas" />;

const Fallback = () => (
  <LoaderWrapper>
    <Flex alignItems="center" justifyContent="center" borderRadius={9999} size={60} mb={5}>
      <Spinner size={48} />
    </Flex>
  </LoaderWrapper>
);

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const withSuspense = Component => props => (
  <Suspense fallback={<Fallback />}>
    <Component {...props} />
  </Suspense>
);

const FullscreenFallback = styled.div`
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${p => p.theme.colors.background.default};
`;

const FullscreenLoader = () => (
  <FullscreenFallback>
    <Spinner size={48} />
  </FullscreenFallback>
);

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const withFullscreenSuspense = Component => props => (
  <Suspense fallback={<FullscreenLoader />}>
    <Component {...props} />
  </Suspense>
);

const LetThisCrashForCrashTest = () => {
  throw new Error("CrashTestRendering");
};

const RedirectMarketToAsset = () => {
  const { currencyId } = useParams<{ currencyId: string }>();
  return <Navigate to={`/asset/${currencyId ?? ""}`} replace />;
};

// Wrapper component for RecoverPlayer with FeatureToggle
const RecoverPlayerWithFeatureToggle = () => {
  return (
    <RecoverRouteGuard>
      <FeatureToggle featureId="protectServicesDesktop">
        {withFullscreenSuspense(RecoverPlayer)({})}
      </FeatureToggle>
    </RecoverRouteGuard>
  );
};

function MainAppContent() {
  const { pathname } = useLocation();
  const hideMainShell = isFullscreenOverlayRoute(pathname);

  return (
    <>
      <Routes>
        <Route path="/recover/:appId" element={<RecoverPlayerWithFeatureToggle />} />
        <Route path="/perps/*" element={withFullscreenSuspense(Perps)({})} />
      </Routes>
      {!hideMainShell && (
        <>
          <SideBar />

          <Page>
            <Routes>
              <Route path="/" element={withSuspense(PortfolioPage)({})} />
              <Route
                path={SETTINGS_ROUTE_PATH}
                element={<SettingsRoute legacySettings={withSuspense(Settings)({})} />}
              />
              <Route path="/devtools" element={withSuspense(DevToolsScreen)({})} />
              <Route path="/accounts" element={<Navigate to="/cryptos" replace />} />
              <Route path="/cryptos" element={withSuspense(CryptoAddresses)({})} />
              <Route path="/assets" element={withSuspense(CryptoAssets)({})} />
              <Route path="/card-new-wallet" element={withSuspense(CardW40)({})} />
              <Route path="/card/:appId?" element={withSuspense(Card)({})} />
              <Route path="/paytab" element={withSuspense(PayTab)({})} />
              <Route path="/manager/reload" element={<Navigate to="/manager" replace />} />
              <Route path="/manager/*" element={withSuspense(Manager)({})} />
              <Route path="/platform" element={withSuspense(PlatformCatalog)({})} />
              <Route path="/platform/:appId" element={<LiveApp />} />
              <Route path="/earn/*" element={withSuspense(Earn)({})} />
              <Route path="/borrow/*" element={withSuspense(Borrow)({})} />
              <Route path="/predictions/*" element={withSuspense(Predictions)({})} />
              <Route path="/exchange/:appId?" element={withSuspense(Exchange)({})} />
              <Route path="/swap-web" element={withSuspense(SwapWeb)({})} />
              <Route
                path="/account/:parentId/:id/*"
                element={withSuspense(AccountDetailRoute)({})}
              />
              <Route path="/account/:id/*" element={withSuspense(AccountDetailRoute)({})} />
              <Route path="/asset/*" element={withSuspense(AssetDetails)({})} />
              <Route path="/swap/*" element={withSuspense(Swap2)({})} />
              <Route path="/market/:currencyId" element={<RedirectMarketToAsset />} />
              <Route path="/market" element={withSuspense(Market)({})} />
              <Route path="/bank/*" element={withSuspense(Bank)({})} />
              <Route path="/analytics" element={withSuspense(Analytics)({})} />
              <Route path="/history" element={withSuspense(History)({})} />
              <Route path="/contacts" element={withSuspense(Contacts)({})} />
              <Route path="/agent-intent" element={withSuspense(AgentIntent)({})} />
            </Routes>
          </Page>
          <Drawer />
          <AppToaster />
        </>
      )}
    </>
  );
}

// Main app layout component that handles the main navigation after onboarding (exported for testing)
export const MainAppLayout = () => {
  const { pathname } = useLocation();
  const theme = useSelector(themeSelector);
  const styledComponentsTheme = useTheme();
  const shouldShowDeferredModals = useShouldShowDeferredModals();

  const backgroundImage = getPageBackground(pathname, theme);

  const isAccountDetailPage = useIsAccountDetailPage(pathname);
  const isNewSettingsPage = useIsNewSettingsPage(pathname);
  const useWallet40Layout = isAccountDetailPage || isNewSettingsPage || isWallet40Page(pathname);

  useEffect(() => {
    preloadBackgrounds();
  }, []);

  return (
    <>
      {shouldShowDeferredModals && (
        <>
          <IsNewVersion />
          <IsSystemLanguageAvailable />
          <IsTermOfUseUpdated />
        </>
      )}
      <GenericAwarenessModalAppStart />
      <SyncNewAccounts priority={2} />

      <div
        className={cn(
          "flex size-full min-w-0 grow flex-row",
          useWallet40Layout &&
            "bg-canvas bg-top-left bg-no-repeat transition-[background-image] duration-200",
        )}
        style={
          useWallet40Layout
            ? backgroundImage
              ? {
                  backgroundImage: `url(${backgroundImage})`,
                  backgroundSize: BACKGROUND_SIZE,
                }
              : undefined
            : {
                backgroundColor: styledComponentsTheme.colors.background.default,
                color: styledComponentsTheme.colors.neutral.c70,
              }
        }
      >
        <MainAppContent />
      </div>

      <NightlyLayer />

      <KeyboardContent sequence="CRASH_TEST">
        <LetThisCrashForCrashTest />
      </KeyboardContent>
    </>
  );
};

export default function Default() {
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);
  const areSettingsLoadedSelector = useSelector(areSettingsLoaded);
  const accounts = useSelector(accountsSelector);
  const analyticsConsoleActive = useEnv("ANALYTICS_CONSOLE");
  const themeConsoleActive = useEnv("DEBUG_THEME");
  const providerNumber = useEnv("FORCE_PROVIDER");
  const baseSocketUrl = useEnv("BASE_SOCKET_URL");
  const ldmkSolanaSignerIsTxcActiveFeatureFlag = useFeature("ldmkSolanaSignerIsTxcActive");
  const ldmkCosmosSignerFeatureFlag = useFeature("ldmkCosmosSigner");
  const ldmkPolkadotSignerFeatureFlag = useFeature("ldmkPolkadotSigner");
  const ldmkXrpSignerFeatureFlag = useFeature("ldmkXrpSigner");
  const ldmkTronSignerFeatureFlag = useFeature("ldmkTronSigner");
  const suiTransportFeatureFlag = useFeature("suiTransport");

  const dmk = useDeviceManagementKit();
  const checkAccountsWithFunds = useCheckAccountWithFunds();

  useAccountsWithFundsListener(accounts, updateIdentify, checkAccountsWithFunds);
  useNewSettingsIdentify();
  useTrackFundsReceived();
  useListenToHidDevices();
  useDeeplink();
  useUSBTroubleshooting();
  useFetchCurrencyAll();
  useFetchCurrencyFrom();
  useRecoverRestoreOnboarding();
  useAutoDismissPostOnboardingEntryPoint();
  useEnforceSupportedLanguage();
  useSuppressQ2TourForNewUsers();
  useSuppressQ3TourForNewUsers();
  useClearOsUpdatesOnDeviceChange();

  const opensDeviceOnboarding = useOpensDeviceOnboarding();
  useEffect(() => {
    if (opensDeviceOnboarding) void loadOnboarding();
  }, [opensDeviceOnboarding]);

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
    // WebHID is now always enabled, set provider if specified
    if (providerNumber) {
      dmk.setProvider(providerNumber);
    }
    // setting provider only at initialisation
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [dmk]);

  useEffect(() => {
    if (baseSocketUrl) {
      dmk?.setWebSocketUrl(baseSocketUrl);
    }
  }, [dmk, baseSocketUrl]);

  useEffect(() => {
    if (!areSettingsLoadedSelector) {
      return;
    }

    // Normal onboarding check
    if (!isRouteAllowedBeforeOnboarding(pathname) && !hasCompletedOnboarding) {
      navigate("/onboarding", { replace: true });
    }
    updateIdentify();
  }, [navigate, pathname, hasCompletedOnboarding, areSettingsLoadedSelector]);

  return (
    <>
      <TriggerAppReady />
      <LiftSplashOnAppAvailability />
      <ExportLogsButton hookToShortcut />
      <TrackAppStart />
      <Idler />
      {process.platform === "darwin" ? <AppRegionDrag /> : null}
      <AppAvailability>
        <AppVersionBlocker>
          <AppLockGate>
            <BridgeSyncProvider>
              <WalletSyncProvider>
                <ContextMenuWrapper>
                  <ModalsLayer />
                  <DebugWrapper>
                    {process.env.MOCK ? <DebugMock /> : null}
                    {process.env.DEBUG_UPDATE ? <DebugUpdater /> : null}
                    {process.env.DEBUG_FIRMWARE_UPDATE ? <DebugFirmwareUpdater /> : null}
                  </DebugWrapper>
                  {process.env.DISABLE_TRANSACTION_BROADCAST ? (
                    <DisableTransactionBroadcastWarning
                      value={process.env.DISABLE_TRANSACTION_BROADCAST}
                    />
                  ) : null}

                  <GlobalDialogs />
                  <GlobalDrawers />

                  <RecoverRestoreRoutes player={<RecoverPlayerWithFeatureToggle />}>
                    <Route
                      path="/onboarding/*"
                      element={
                        <>
                          <Suspense
                            fallback={opensDeviceOnboarding ? <OnboardingFallback /> : <Fallback />}
                          >
                            <Onboarding />
                          </Suspense>
                          <Drawer />
                        </>
                      }
                    />
                    <Route path="/sync-onboarding/*" element={withSuspense(SyncOnboarding)({})} />
                    <Route
                      path="/post-onboarding"
                      element={
                        <>
                          <Suspense fallback={<Fallback />}>
                            <PostOnboardingScreen />
                          </Suspense>
                          <Drawer />
                        </>
                      }
                    />
                    <Route path="/recover-restore" element={withSuspense(RecoverRestore)({})} />

                    <Route
                      path="/USBTroubleshooting"
                      element={
                        <Suspense fallback={<Fallback />}>
                          <USBTroubleshooting onboarding={!hasCompletedOnboarding} />
                        </Suspense>
                      }
                    />

                    {hasCompletedOnboarding ? (
                      <Route path="/*" element={<MainAppLayout />} />
                    ) : (
                      <>
                        <Route
                          path={SETTINGS_ROUTE_PATH}
                          element={withSuspense(WelcomeScreenSettings)({})}
                        />
                        <Route
                          path="/recover/:appId"
                          element={<RecoverPlayerWithFeatureToggle />}
                        />
                      </>
                    )}
                  </RecoverRestoreRoutes>
                </ContextMenuWrapper>
              </WalletSyncProvider>
            </BridgeSyncProvider>
          </AppLockGate>
        </AppVersionBlocker>
      </AppAvailability>

      {analyticsConsoleActive ? (
        <AnalyticsConsole subscribeWalletAppEvents={webview.onAnalyticsEvent} />
      ) : null}
      {themeConsoleActive || process.env.DEBUG_THEME ? <ThemeConsole /> : null}
    </>
  );
}
