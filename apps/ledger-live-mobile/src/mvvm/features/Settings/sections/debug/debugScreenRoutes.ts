import type { DebugScreenId } from "@features/flow-settings-debug";
import { ScreenName } from "~/const";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";

type ParameterlessSettingsRoute = {
  [
    Route in keyof SettingsNavigatorStackParamList
  ]: undefined extends SettingsNavigatorStackParamList[Route] ? Route : never;
}[keyof SettingsNavigatorStackParamList];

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
  swiper: ScreenName.DebugSwipe,
  queuedDrawers: ScreenName.DebugQueuedDrawers,
  payContactSuccess: ScreenName.DebugPayContactSuccess,
  sendSuccess: ScreenName.DebugSendSuccess,
  deviceIntentExecutor: ScreenName.DebugDeviceIntentExecutor,
  deviceOnboarding: ScreenName.DebugDeviceOnboarding,
  osUpdates: ScreenName.DebugOsUpdates,
  firmwareUpdate: ScreenName.DebugFirmwareUpdate,
  installSetOfApps: ScreenName.DebugInstallSetOfApps,
  largeScreenUpsell: ScreenName.DebugLargeScreenUpsell,
  customLockScreen: ScreenName.DebugCustomLockScreen,
  postOnboarding: ScreenName.DebugPostOnboarding,
  productTour: ScreenName.DebugProductTour,
  contentCards: ScreenName.DebugContentCards,
  analyticsConsentQa: ScreenName.DebugAnalyticsConsentQA,
  notificationsPromptQa: ScreenName.DebugNotificationsPromptQA,
  playground: ScreenName.DebugPlayground,
  moreFeatures: ScreenName.DebugFeatures,

  deviceSimulation: ScreenName.DebugDeviceSimulation,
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
  moreGenerators: ScreenName.DebugGenerators,
} as const satisfies Record<DebugScreenId<"mobile">, ParameterlessSettingsRoute>;

export function getMobileDebugRoute(screen: DebugScreenId): ParameterlessSettingsRoute | undefined {
  const routes: Partial<Record<DebugScreenId, ParameterlessSettingsRoute>> =
    MOBILE_DEBUG_SCREEN_ROUTES;
  return routes[screen];
}
