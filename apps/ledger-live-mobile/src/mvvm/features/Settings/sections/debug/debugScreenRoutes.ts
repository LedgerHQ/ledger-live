import type { DebugScreenId } from "@features/flow-settings-debug";
import { ScreenName } from "~/const";
import { LARGE_MOVER_DEBUG_PARAMS } from "LLM/features/LandingPages/screens/LargeMoverLandingPage/const";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";

type ParameterlessSettingsRoute = {
  [
    Route in keyof SettingsNavigatorStackParamList
  ]: undefined extends SettingsNavigatorStackParamList[Route] ? Route : never;
}[keyof SettingsNavigatorStackParamList];

type SettingsRouteWithParams = {
  [Route in keyof SettingsNavigatorStackParamList]: {
    name: Route;
    params: SettingsNavigatorStackParamList[Route];
  };
}[keyof SettingsNavigatorStackParamList];

type MobileDebugRoute = ParameterlessSettingsRoute | SettingsRouteWithParams;

export const MOBILE_DEBUG_SCREEN_ROUTES = {
  devTools: ScreenName.DebugDevTools,

  swap: ScreenName.DebugSwap,
  snackbars: ScreenName.DebugSnackbars,
  tooltip: ScreenName.DebugTooltip,
  termsOfUse: ScreenName.DebugTermsOfUse,
  transactionsAlerts: ScreenName.DebugTransactionsAlerts,
  startTour: ScreenName.DebugStartTour,
  lottie: ScreenName.DebugLottie,
  videos: ScreenName.DebugVideos,
  queuedDrawers: ScreenName.DebugQueuedDrawers,
  payContactSuccess: ScreenName.DebugPayContactSuccess,
  sendSuccess: ScreenName.DebugSendSuccess,
  deviceIntentExecutor: ScreenName.DebugDeviceIntentExecutor,
  infoState: ScreenName.DebugDeviceIntentExecutorInfoState,
  deviceActionContent: ScreenName.DebugDeviceIntentExecutorContent,
  deviceOnboarding: ScreenName.DebugDeviceOnboarding,
  osUpdates: ScreenName.DebugOsUpdates,
  firmwareUpdate: ScreenName.DebugFirmwareUpdate,
  installSetOfApps: ScreenName.DebugInstallSetOfApps,
  largeScreenUpsell: ScreenName.DebugLargeScreenUpsell,
  customLockScreen: ScreenName.DebugCustomLockScreen,
  postOnboarding: ScreenName.DebugPostOnboarding,
  deviceSimulation: ScreenName.DebugDeviceSimulation,
  productTour: ScreenName.DebugProductTour,
  contentCards: ScreenName.DebugContentCards,
  analyticsConsentQa: ScreenName.DebugAnalyticsConsentQA,
  notificationsPromptQa: ScreenName.DebugNotificationsPromptQA,
  playground: ScreenName.DebugPlayground,
  largeMover: {
    name: ScreenName.LargeMoverLandingPage,
    params: LARGE_MOVER_DEBUG_PARAMS,
  },
  moreFeatures: ScreenName.DebugFeatures,

  featureFlags: { name: ScreenName.DebugDevTools, params: { toolId: "feature-flags" } },
  appToggles: { name: ScreenName.DebugDevTools, params: { toolId: "app-toggles" } },
  env: { name: ScreenName.DebugDevTools, params: { toolId: "env" } },
  coinConfig: { name: ScreenName.DebugDevTools, params: { toolId: "coin-config" } },
  moreConfiguration: ScreenName.DebugConfiguration,

  mockServer: ScreenName.DebugMockServer,
  httpTransport: ScreenName.DebugHttpTransport,

  logs: ScreenName.DebugLogs,
  applicationState: ScreenName.DebugStore,
  network: ScreenName.DebugNetwork,
  crashes: ScreenName.DebugCrash,
  storageMigration: ScreenName.DebugStorageMigration,
  bluetoothAndLocation: ScreenName.DebugBluetoothAndLocationServices,
  cameraPermission: ScreenName.DebugCameraPermissions,

  startupPerformance: ScreenName.DebugPerformance,

  mockAccounts: ScreenName.DebugMockGenerateAccounts,
  mockAccountsByType: ScreenName.DebugMockGenerateAccountsByType,
} as const satisfies Record<DebugScreenId<"mobile">, MobileDebugRoute>;

export function getMobileDebugRoute(screen: DebugScreenId): MobileDebugRoute | undefined {
  const routes: Partial<Record<DebugScreenId, MobileDebugRoute>> = MOBILE_DEBUG_SCREEN_ROUTES;
  return routes[screen];
}
