import type { Device } from "@ledgerhq/types-devices";
import { ScreenName } from "~/const";
import { FilterByDeviceModelId } from "../../BleDevicePairingFlow/BleDevicesScanning";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { SettingsHomeSectionId } from "@features/flow-settings";
import type { DebugSectionId } from "@features/flow-settings-debug";
import { LargeMoverLandingPageParams } from "./LandingPagesNavigator";

export type SettingsNavigatorStackParamList = {
  [ScreenName.SettingsScreen]: undefined;
  [ScreenName.SettingsSection]: {
    section: SettingsHomeSectionId | "developer" | "debug";
    debugSection?: DebugSectionId;
  };
  [ScreenName.CountervalueSettings]: undefined;
  [ScreenName.GeneralSettings]: undefined;
  [ScreenName.AnalyticsPreferencesSettings]: { initialTogglesOff?: boolean } | undefined;
  [ScreenName.AccountsSettings]: undefined;
  [ScreenName.AboutSettings]: undefined;
  [ScreenName.NotificationsSettings]: undefined;
  [ScreenName.HelpSettings]: undefined;
  [ScreenName.Resources]: undefined;
  [ScreenName.CryptoAssetsSettings]: undefined;
  [ScreenName.CurrencySettings]: {
    currencyId: string;
    headerTitle?: string;
  };
  [ScreenName.EditCurrencyUnits]: {
    currency: CryptoCurrency;
  };
  [ScreenName.ExperimentalSettings]: undefined;
  [ScreenName.DeveloperSettings]: undefined;
  [ScreenName.DeveloperCustomManifest]: undefined;
  [ScreenName.ExchangeDeveloperMode]: undefined;
  [ScreenName.CustomCALRefInput]: undefined;
  [ScreenName.DebugSettings]: undefined;
  [ScreenName.DebugAnalyticsConsentQA]: undefined;
  [ScreenName.DebugNotificationsPromptQA]: undefined;
  [ScreenName.DebugFeatureFlags]: undefined;
  [ScreenName.DebugLargeScreenUpsell]: undefined;
  [ScreenName.DebugCustomLockScreen]: undefined;
  [ScreenName.DebugPostOnboarding]: undefined;
  [ScreenName.DebugInformation]: undefined;
  [ScreenName.DebugPerformance]: undefined;
  [ScreenName.DebugDebugging]: undefined;
  [ScreenName.DebugDeviceIntentExecutor]: undefined;
  [ScreenName.DebugDeviceIntentExecutorContent]: undefined;
  [ScreenName.DebugDeviceIntentExecutorInfoState]: undefined;
  [ScreenName.DebugDeviceIntentExecutorConnectDevice]: undefined;
  [ScreenName.DebugDeviceIntentExecutorConnectNewDevice]: undefined;
  [ScreenName.DebugDeviceIntentExecutorConnectKnownOrNewDevice]: undefined;
  [ScreenName.DebugDeviceIntentExecutorConnectNewDeviceAnimations]: undefined;
  [ScreenName.DebugDeviceIntentExecutorContactsValidation]: undefined;
  [ScreenName.DebugDeviceIntentExecutorInitialization]: undefined;
  [ScreenName.DebugDeviceIntentExecutorInitializerStates]: undefined;
  [ScreenName.DebugDeviceIntentExecutorOrchestration]: undefined;
  [ScreenName.DebugOsUpdates]: undefined;
  [ScreenName.DebugOsUpdateGallery]: undefined;
  [ScreenName.DebugOsUpdateOrchestrator]: undefined;
  [ScreenName.DebugConfiguration]: undefined;
  [ScreenName.DebugFeatures]:
    | {
        pairedDevice?: Device | null;
      }
    | undefined;
  [ScreenName.DebugStartTour]: undefined;
  [ScreenName.DebugConnectivity]: undefined;
  [ScreenName.DebugMockServer]: { url?: string; token?: string } | undefined;
  [ScreenName.DebugGenerators]: undefined;
  [ScreenName.DebugContentCards]: undefined;
  [ScreenName.DebugMockGenerateAccounts]: undefined;
  [ScreenName.DebugMockGenerateAccountsByType]: undefined;

  [ScreenName.DebugNetwork]: undefined;
  [ScreenName.DebugCommandSender]: {
    deviceId: string;
  };
  [ScreenName.DebugSwap]: undefined;
  [ScreenName.DebugBLEDevicePairing]: {
    areKnownDevicesDisplayed: boolean;
    onSuccessAddToKnownDevices: boolean;
    filterByDeviceModelId?: FilterByDeviceModelId;
  };
  [ScreenName.DebugCrash]: undefined;
  [ScreenName.DebugStore]: undefined;
  [ScreenName.DebugEnv]: undefined;
  [ScreenName.DebugDeviceSimulation]: undefined;
  [ScreenName.DebugHttpTransport]: undefined;
  [ScreenName.DebugLogs]: undefined;
  [ScreenName.DebugLottie]: undefined;
  [ScreenName.DebugDevTools]: { toolId?: string } | undefined;
  [ScreenName.DebugDeviceOnboarding]: undefined;
  [ScreenName.DebugPayContactSuccess]: { recipient?: "me" } | undefined;
  [ScreenName.DebugSendSuccess]: undefined;
  [ScreenName.DebugPlayground]: undefined;
  [ScreenName.DebugBluetoothAndLocationServices]: undefined;
  [ScreenName.DebugStorageMigration]: undefined;
  [ScreenName.DebugTermsOfUse]: undefined;
  [ScreenName.DebugVideos]: undefined;
  [ScreenName.DebugInstallSetOfApps]: undefined;
  [ScreenName.BenchmarkQRStream]: undefined;
  [ScreenName.OnboardingLanguage]: undefined;
  [ScreenName.PostOnboardingDebugScreen]: undefined;
  [ScreenName.DebugSnackbars]: undefined;
  [ScreenName.DebugTransactionsAlerts]: undefined;
  [ScreenName.DebugFetchCustomImage]: undefined;
  [ScreenName.DebugFirmwareUpdate]: undefined;
  [ScreenName.DebugCustomImageGraphics]: undefined;
  [ScreenName.DebugCameraPermissions]: undefined;
  [ScreenName.DebugQueuedDrawers]: undefined;
  [ScreenName.DebugQueuedDrawerScreen0]: undefined;
  [ScreenName.DebugQueuedDrawerScreen1]: undefined;
  [ScreenName.DebugQueuedDrawerScreen2]: undefined;
  [ScreenName.LargeMoverLandingPage]: LargeMoverLandingPageParams;
  [ScreenName.DebugTooltip]: undefined;
  [ScreenName.DebugProductTour]: undefined;
  [ScreenName.DebugQ2WalletV4Tour]: undefined;
  [ScreenName.DebugQ3WalletV4Tour]: undefined;
};
