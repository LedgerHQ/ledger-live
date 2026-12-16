import React, { useMemo } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { isOpenableMenu } from "@features/flow-settings-debug";
import { useIsSettingsHomeEnabled } from "@features/flow-settings/native";
import { useTranslation } from "~/context/Locale";
import { useTheme } from "styled-components/native";
import { useTheme as useLumenTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { getStackNavigationConfigV4 } from "LLM/components/Navigation/getStackNavigationConfigV4";
import type { LumenNativeStackNavigationOptions } from "LLM/components/Navigation";
import { ScreenName } from "~/const";
import DebugConfiguration from "~/screens/Settings/Debug/Configuration";
import DebugConnectivity, {
  connectivityHeaderOptions,
} from "~/screens/Settings/Debug/Connectivity";
import { MockServerSettingsScreen } from "LLM/features/MockServer";
import DebugCustomImageGraphics from "~/screens/Settings/Debug/Features/CustomImageGraphics";
import DebugDebugging from "~/screens/Settings/Debug/Debugging";
import DebugDeviceIntentExecutor from "~/screens/Settings/Debug/Features/DeviceIntentExecutor";
import DebugEnv from "~/screens/Settings/Debug/Configuration/DebugEnv";
import { DeviceSimulationToolScreen } from "LLM/features/Settings/sections/debug/DeviceSimulationTool/DeviceSimulationToolScreen";
import DebugLargeScreenUpsell from "LLM/features/LargeScreenUpsell/Debug";
import { CustomLockScreenToolScreen } from "LLM/features/Settings/sections/debug/CustomLockScreenToolScreen";
import { PerformanceToolScreen } from "LLM/features/Settings/sections/debug/PerformanceTool/PerformanceToolScreen";
import { ApplicationStateToolScreen } from "LLM/features/Settings/sections/debug/ApplicationStateTool/ApplicationStateToolScreen";
import { BluetoothAndLocationScreen } from "LLM/features/Settings/sections/debug/BluetoothAndLocation/BluetoothAndLocationScreen";
import { CameraPermissionsScreen } from "LLM/features/Settings/sections/debug/CameraPermissions/CameraPermissionsScreen";
import { CrashesToolScreen } from "LLM/features/Settings/sections/debug/CrashesTool/CrashesToolScreen";
import { LogsToolScreen } from "LLM/features/Settings/sections/debug/LogsTool/LogsToolScreen";
import { NetworkToolScreen } from "LLM/features/Settings/sections/debug/NetworkTool/NetworkToolScreen";
import { StorageMigrationToolScreen } from "LLM/features/Settings/sections/debug/StorageMigrationTool/StorageMigrationToolScreen";
import { LottieToolScreen } from "LLM/features/Settings/sections/debug/LottieTool/LottieToolScreen";
import { VideosToolScreen } from "LLM/features/Settings/sections/debug/VideosTool/VideosToolScreen";
import { TransactionsAlertsToolScreen } from "LLM/features/Settings/sections/debug/TransactionsAlertsTool/TransactionsAlertsToolScreen";
import { StartTourToolScreen } from "LLM/features/Settings/sections/debug/StartTourTool/StartTourToolScreen";
import { TermsOfUseToolScreen } from "LLM/features/Settings/sections/debug/TermsOfUseTool/TermsOfUseToolScreen";
import { TooltipToolScreen } from "LLM/features/Settings/sections/debug/TooltipTool/TooltipToolScreen";
import { MockAccountsToolScreen } from "LLM/features/Settings/sections/debug/MockAccountsTool/MockAccountsToolScreen";
import { SnackbarsToolScreen } from "LLM/features/Settings/sections/debug/SnackbarsTool/SnackbarsToolScreen";
import { SwapToolScreen } from "LLM/features/Settings/sections/debug/SwapTool/SwapToolScreen";
import { PostOnboardingToolScreen } from "LLM/features/Settings/sections/debug/PostOnboardingTool/PostOnboardingToolScreen";
import DebugOsUpdateOrchestrator from "LLM/features/OsUpdate/Debug";
import DebugOsUpdates from "LLM/features/OsUpdate/Debug/OsUpdatesDebugHub";
import DebugOsUpdateGallery from "LLM/features/OsUpdate/Debug/Gallery";
import DebugFeatureFlags from "~/screens/FeatureFlagsSettings";
import DebugFeatures from "~/screens/Settings/Debug/Features";
import DebugFetchCustomImage, {
  debugFetchCustomImageHeaderOptions,
} from "~/screens/Settings/Debug/Features/FetchCustomImage";
import DebugFirmwareUpdate from "~/screens/Settings/Debug/Features/FirmwareUpdate";
import DebugGenerators from "~/screens/Settings/Debug/Generators";
import { ContentCardsToolScreen } from "LLM/features/Settings/sections/debug/ContentCardsTool/ContentCardsToolScreen";
import DebugHttpTransport from "~/screens/Settings/Debug/Connectivity/DebugHttpTransport";
import DebugInformation from "~/screens/Settings/Debug/Information";
import { InstallSetOfAppsToolScreen } from "~/screens/Settings/Debug/Features/InstallSetOfApps/InstallSetOfAppsToolScreen";
import DebugDevTools from "LLM/features/DevTools/screens/DevToolsScreen";
import DebugDeviceOnboarding from "LLM/features/DeviceOnboarding/Debug";
import DebugCommandSender from "~/screens/Settings/Debug/Connectivity/CommandSender";
import DebugPayContactSuccess from "~/screens/Settings/Debug/Features/PayContactSuccess";
import DebugSendSuccess from "~/screens/Settings/Debug/Features/SendSuccess";
import DebugPlayground from "~/screens/Settings/Debug/Playground";
import DebugSettings from "~/screens/Settings/Debug";
import { AnalyticsConsentQaToolScreen } from "LLM/features/Settings/sections/debug/AnalyticsConsentQaTool/AnalyticsConsentQaToolScreen";
import { NotificationsPromptQaToolScreen } from "LLM/features/Settings/sections/debug/NotificationsPromptQaTool/NotificationsPromptQaToolScreen";
import DebugDeviceActionContentScreen from "~/screens/Settings/Debug/Features/DeviceIntentExecutor/DeviceActionContentScreen";
import DebugInfoStateScreen from "LLM/features/Settings/sections/debug/InfoStateTool/InfoStateToolScreen";
import DebugConnectDeviceScreen from "~/screens/Settings/Debug/Features/DeviceIntentExecutor/ConnectDeviceScreen";
import DebugConnectNewDeviceScreen from "~/screens/Settings/Debug/Features/DeviceIntentExecutor/ConnectNewDeviceScreen";
import DebugConnectNewDeviceAnimationsScreen from "~/screens/Settings/Debug/Features/DeviceIntentExecutor/ConnectNewDeviceAnimationsScreen";
import DebugConnectKnownOrNewDeviceScreen from "~/screens/Settings/Debug/Features/DeviceIntentExecutor/ConnectKnownOrNewDeviceScreen";
import DebugDeviceIntentExecutorContactsValidation from "~/screens/Settings/Debug/Features/DeviceIntentExecutor/ContactsValidationScreen";
import DebugDeviceIntentExecutorInitialization from "~/screens/Settings/Debug/Features/DeviceIntentExecutor/InitializationScreen";
import DebugInitializerStatesScreen from "~/screens/Settings/Debug/Features/DeviceIntentExecutor/InitializerStatesScreen";
import DebugDeviceIntentExecutorOrchestration from "~/screens/Settings/Debug/Features/DeviceIntentExecutor/OrchestrationScreen";
import AccountsSettings from "~/screens/Settings/Accounts";
import AboutSettings from "~/screens/Settings/About";
import Resources from "~/screens/Settings/Resources";
import GeneralSettings from "~/screens/Settings/General";
import AnalyticsPreferencesSettings from "~/screens/Settings/AnalyticsPreferencesSettings";
import CountervalueSettings from "~/screens/Settings/General/CountervalueSettings";
import NotificationsSettings from "~/screens/Settings/Notifications";
import HelpSettings from "~/screens/Settings/Help";
import CurrenciesList from "~/screens/Settings/CryptoAssets/Currencies/CurrenciesList";
import CurrencySettings from "~/screens/Settings/CryptoAssets/Currencies/CurrencySettings";
import ExperimentalSettings from "LLM/features/Settings/screens/Experimental";
import DeveloperSettings, {
  DeveloperCustomManifest,
  ExchangeDeveloperMode,
} from "~/screens/Settings/Developer";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import HelpButton from "~/screens/Settings/HelpButton";
import OnboardingStepLanguage from "~/screens/Onboarding/steps/language";
import { GenerateMockAccountSelectScreen } from "~/screens/Settings/Debug/Generators/GenerateMockAccountsSelect";
import { MockAccountsByTypeToolScreen } from "LLM/features/Settings/sections/debug/MockAccountsByTypeTool/MockAccountsByTypeToolScreen";
import { useNoNanoBuyNanoWallScreenOptions } from "~/context/NoNanoBuyNanoWall";
import PostOnboardingDebugScreen from "~/screens/PostOnboarding/PostOnboardingDebugScreen";
import { SettingsNavigatorStackParamList } from "./types/SettingsNavigator";
import BleEDevicePairingScreen from "~/screens/Settings/Debug/Features/BleDevicePairingScreen";
import EditCurrencyUnits from "~/screens/Settings/CryptoAssets/Currencies/EditCurrencyUnits";
import {
  EmptyScreen,
  MainTestScreen,
  TestScreenWithDrawerForcingToBeOpened,
  TestScreenWithDrawerRequestingToBeOpened,
} from "LLM/components/QueuedDrawer/TestScreens";
import { LargeMoverDebugLandingPage } from "LLM/features/LandingPages/screens/LargeMoverLandingPage/LargeMoverDebugLandingPage";
import CustomCALRefInput from "~/screens/Settings/Developer/CustomCALRefInput";
import ProductTourScreenDebug from "LLM/features/ProductTour/Debug";
import Q2WalletV4TourScreenDebug from "LLM/features/Q2WalletV4Tour/Debug";
import Q3WalletV4TourScreenDebug from "LLM/features/Q3WalletV4Tour/Debug";
import { SettingsHomeHeaderTitle } from "LLM/features/Settings/components/SettingsHomeHeaderTitle/SettingsHomeHeaderTitle";
import { SettingsHomeScreen } from "LLM/features/Settings/screens/SettingsHomeScreen";
import { SettingsSectionScreen } from "LLM/features/Settings/screens/SettingsSectionScreen";
import { HiddenAssetsScreen } from "LLM/features/Settings/screens/HiddenAssetsScreen";
import { SettingsAssetSettingsScreen } from "LLM/features/Settings/screens/SettingsAssetSettingsScreen";
import { useSettingsLabels } from "@features/flow-settings";
import { withNewSettings } from "LLM/features/Settings/screens/legacySettingsScreen";
import { UnmountOnBlur } from "./utils/UnmountOnBlur";

const Stack = createNativeStackNavigator<SettingsNavigatorStackParamList>();

const unmountOnBlur = ({ children }: { children: React.ReactNode }) => (
  <UnmountOnBlur>{children}</UnmountOnBlur>
);

const renderHelpButton = () => <HelpButton />;
const renderSettingsHomeTitle = ({ title }: { title: string }) => (
  <SettingsHomeHeaderTitle title={title} />
);

type LegacySettingsScreen = Readonly<{
  name:
    | ScreenName.GeneralSettings
    | ScreenName.AccountsSettings
    | ScreenName.AboutSettings
    | ScreenName.NotificationsSettings
    | ScreenName.HelpSettings;
  component: React.ComponentType;
  legacyTitleKey: string;
  /** Title once the new Settings are on, for the screens that stay in place (Help). */
  newTitleKey?: string;
  layout?: typeof unmountOnBlur;
}>;

const LEGACY_SETTINGS_SCREENS: readonly LegacySettingsScreen[] = [
  {
    name: ScreenName.GeneralSettings,
    component: withNewSettings(GeneralSettings, "general"),
    legacyTitleKey: "settings.display.title",
    layout: unmountOnBlur,
  },
  {
    name: ScreenName.AccountsSettings,
    component: withNewSettings(AccountsSettings, "accounts"),
    legacyTitleKey: "settings.accounts.title",
  },
  {
    name: ScreenName.AboutSettings,
    component: withNewSettings(AboutSettings, "about"),
    legacyTitleKey: "settings.about.title",
  },
  {
    name: ScreenName.NotificationsSettings,
    component: withNewSettings(NotificationsSettings, "notifications"),
    legacyTitleKey: "settings.notifications.title",
  },
  {
    name: ScreenName.HelpSettings,
    component: withNewSettings(HelpSettings, "help"),
    legacyTitleKey: "settings.help.header",
    newTitleKey: "myWallet.help.title",
  },
];

export default function SettingsNavigator() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const stackNavConfig = useMemo(() => getStackNavigatorConfig(colors), [colors]);
  const noNanoBuyNanoWallScreenOptions = useNoNanoBuyNanoWallScreenOptions();
  const isSettingsHomeEnabled = useIsSettingsHomeEnabled();
  const { theme: lumenTheme } = useLumenTheme();
  const settingsNavConfig = useMemo(
    () => ({ ...getStackNavigationConfigV4(lumenTheme), headerLeft: undefined }),
    [lumenTheme],
  );
  const settingsLabels = useSettingsLabels();
  const settingsHomeOptions = useMemo(
    (): LumenNativeStackNavigationOptions =>
      isSettingsHomeEnabled
        ? {
            ...settingsNavConfig,
            title: t("settings.title"),
            lumenNavBar: { renderCenter: renderSettingsHomeTitle },
          }
        : { title: t("settings.header"), headerRight: renderHelpButton },
    [isSettingsHomeEnabled, settingsNavConfig, t],
  );

  const hiddenAssetsOptions = useMemo(
    (): LumenNativeStackNavigationOptions => ({
      ...settingsNavConfig,
      title: t("settings.assetManagement.hiddenTokens.sheetTitle"),
      lumenNavBar: {
        density: "expanded",
        description: t("settings.assetManagement.hiddenTokens.sheetDescription"),
      },
    }),
    [settingsNavConfig, t],
  );

  return (
    <Stack.Navigator screenOptions={stackNavConfig}>
      <Stack.Screen
        name={ScreenName.SettingsScreen}
        component={SettingsHomeScreen}
        options={settingsHomeOptions}
      />
      <Stack.Screen
        name={ScreenName.SettingsSection}
        component={SettingsSectionScreen}
        options={({ route }) => {
          const { section, debugSection } = route.params;
          return {
            ...settingsNavConfig,
            title:
              section === "debug" && isOpenableMenu(debugSection, "mobile")
                ? t(`settings.debug.sections.${debugSection}`)
                : settingsLabels.sections[section],
          };
        }}
      />
      <Stack.Screen
        name={ScreenName.SettingsHiddenAssets}
        component={HiddenAssetsScreen}
        options={hiddenAssetsOptions}
      />
      <Stack.Screen
        name={ScreenName.SettingsAssetSettings}
        component={SettingsAssetSettingsScreen}
        options={{ ...settingsNavConfig, title: t("settings.assetManagement.assetSettings.title") }}
      />
      {LEGACY_SETTINGS_SCREENS.map(({ name, component, legacyTitleKey, newTitleKey, layout }) => (
        <Stack.Screen
          key={name}
          name={name}
          component={component}
          layout={layout}
          options={
            isSettingsHomeEnabled
              ? { ...settingsNavConfig, title: newTitleKey ? t(newTitleKey) : "" }
              : { title: t(legacyTitleKey) }
          }
        />
      ))}
      <Stack.Screen
        name={ScreenName.CountervalueSettings}
        component={CountervalueSettings}
        options={{
          title: t("settings.display.counterValue"),
        }}
      />
      <Stack.Screen
        name={ScreenName.AnalyticsPreferencesSettings}
        component={AnalyticsPreferencesSettings}
        options={{
          title: "",
          headerStyle: {
            backgroundColor: colors.neutral.c00,
          },
        }}
      />
      <Stack.Screen
        name={ScreenName.Resources}
        component={Resources}
        options={{ title: t("settings.resources") }}
      />
      <Stack.Screen
        name={ScreenName.CryptoAssetsSettings}
        component={CurrenciesList}
        options={{ title: t("settings.accounts.cryptoAssets.header") }}
      />
      <Stack.Screen
        name={ScreenName.CurrencySettings}
        component={CurrencySettings}
        options={({ route }) => ({
          title: route.params?.headerTitle,
          headerRight: undefined,
        })}
        {...noNanoBuyNanoWallScreenOptions}
      />

      <Stack.Screen
        name={ScreenName.EditCurrencyUnits}
        component={EditCurrencyUnits}
        options={{
          title: t("account.settings.accountUnits.title"),
        }}
      />

      <Stack.Screen
        name={ScreenName.ExperimentalSettings}
        component={ExperimentalSettings}
        options={{
          title: t("settings.experimental.title"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DeveloperSettings}
        component={DeveloperSettings}
        options={{
          title: t("settings.developer.title"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DeveloperCustomManifest}
        component={DeveloperCustomManifest}
        options={{
          ...settingsNavConfig,
          title: t("settings.developer.customManifest.title"),
        }}
      />
      <Stack.Screen
        name={ScreenName.ExchangeDeveloperMode}
        component={ExchangeDeveloperMode}
        options={{
          title: t("settings.developer.exchangeDeveloperMode.title"),
          // headerTitleStyle width not supported in native-stack; rely on default layout
        }}
      />
      <Stack.Screen
        name={ScreenName.CustomCALRefInput}
        component={CustomCALRefInput}
        options={{
          ...settingsNavConfig,
          title: t("settings.developer.customCALRef.title"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugSettings}
        component={DebugSettings}
        options={{
          title: "Debug",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugAnalyticsConsentQA}
        component={AnalyticsConsentQaToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.analyticsConsentQa"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugNotificationsPromptQA}
        component={NotificationsPromptQaToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.notificationsPromptQa"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugNetwork}
        component={NetworkToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.network"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugConfiguration}
        component={DebugConfiguration}
        options={{
          title: "Configuration",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDebugging}
        component={DebugDebugging}
        options={{
          title: "Debugging",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugInformation}
        component={DebugInformation}
        options={{
          title: "Information",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugGenerators}
        component={DebugGenerators}
        options={{
          title: "Generators and Destructors",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugContentCards}
        component={ContentCardsToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.contentCards"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugConnectivity}
        component={DebugConnectivity}
        options={connectivityHeaderOptions}
      />
      <Stack.Screen
        name={ScreenName.DebugMockServer}
        component={MockServerSettingsScreen}
        options={{
          ...settingsNavConfig,
          title: "Mock server",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugFeatures}
        component={DebugFeatures}
        options={{
          title: "Features",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugStartTour}
        component={StartTourToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.startTour"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutor}
        component={DebugDeviceIntentExecutor}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.deviceIntentExecutor"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorContent}
        component={DebugDeviceActionContentScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.deviceActionContent"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorInfoState}
        component={DebugInfoStateScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.infoState"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorConnectDevice}
        component={DebugConnectDeviceScreen}
        options={{
          ...settingsNavConfig,
          title: "DIE Connect Device",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorConnectNewDevice}
        component={DebugConnectNewDeviceScreen}
        options={{
          ...settingsNavConfig,
          title: "Connect New Device",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorConnectKnownOrNewDevice}
        component={DebugConnectKnownOrNewDeviceScreen}
        options={{
          ...settingsNavConfig,
          title: "Connect Known Or New Device",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorConnectNewDeviceAnimations}
        component={DebugConnectNewDeviceAnimationsScreen}
        options={{
          ...settingsNavConfig,
          title: "Connect New Device animations",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorContactsValidation}
        component={DebugDeviceIntentExecutorContactsValidation}
        options={{
          ...settingsNavConfig,
          title: "DIE Contacts validation",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorInitialization}
        component={DebugDeviceIntentExecutorInitialization}
        options={{
          ...settingsNavConfig,
          title: "DIE Initialization",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorInitializerStates}
        component={DebugInitializerStatesScreen}
        options={{
          ...settingsNavConfig,
          title: "DIE Initializer States",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceIntentExecutorOrchestration}
        component={DebugDeviceIntentExecutorOrchestration}
        options={{
          ...settingsNavConfig,
          title: "DIE Orchestration",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugFeatureFlags}
        component={DebugFeatureFlags}
        options={{
          title: "Feature Flags",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugLargeScreenUpsell}
        component={DebugLargeScreenUpsell}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.largeScreenUpsell"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugCustomLockScreen}
        component={CustomLockScreenToolScreen}
        options={{ ...settingsNavConfig, title: t("settings.debug.entries.customLockScreen") }}
      />
      <Stack.Screen
        name={ScreenName.DebugPostOnboarding}
        component={PostOnboardingToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.postOnboarding"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugOsUpdates}
        component={DebugOsUpdates}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.osUpdates"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugOsUpdateGallery}
        component={DebugOsUpdateGallery}
        options={{
          ...settingsNavConfig,
          headerShown: false,
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugOsUpdateOrchestrator}
        component={DebugOsUpdateOrchestrator}
        options={{
          ...settingsNavConfig,
          title: "Live flow",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugInstallSetOfApps}
        component={InstallSetOfAppsToolScreen}
        options={{
          ...settingsNavConfig,
          title: "Install set of apps",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugMockGenerateAccounts}
        component={GenerateMockAccountSelectScreen}
        options={{
          ...settingsNavConfig,
          title: "Generate mock accounts",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugMockGenerateAccountsByType}
        component={MockAccountsByTypeToolScreen}
        options={{
          ...settingsNavConfig,
          title: "Generate accounts by type",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugPlayground}
        component={DebugPlayground}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.playground"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDevTools}
        component={DebugDevTools}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceOnboarding}
        component={DebugDeviceOnboarding}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugBluetoothAndLocationServices}
        component={BluetoothAndLocationScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.bluetoothAndLocation"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugStorageMigration}
        component={StorageMigrationToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.storageMigration"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugSwap}
        component={SwapToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.swap"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugBLEDevicePairing}
        component={BleEDevicePairingScreen}
        options={{
          title: "Debug Ble Pairing Flow",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugCommandSender}
        component={DebugCommandSender}
        options={{
          title: "Command Sender",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugCrash}
        component={CrashesToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.crashes"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugStore}
        component={ApplicationStateToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.applicationState"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugDeviceSimulation}
        component={DeviceSimulationToolScreen}
        options={{
          ...settingsNavConfig,
          title: "Device simulation (QA)",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugEnv}
        component={DebugEnv}
        options={{
          title: "Environment Variables",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugHttpTransport}
        component={DebugHttpTransport}
        options={{
          ...settingsNavConfig,
          title: "HTTP Transport",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugLogs}
        component={LogsToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.logs"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugLottie}
        component={LottieToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.lottie"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugVideos}
        component={VideosToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.videos"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugTooltip}
        component={TooltipToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.tooltip"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugFetchCustomImage}
        component={DebugFetchCustomImage}
        options={debugFetchCustomImageHeaderOptions}
      />
      <Stack.Screen
        name={ScreenName.DebugFirmwareUpdate}
        component={DebugFirmwareUpdate}
        options={{
          ...settingsNavConfig,
          title: "Debug Firmware update",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugCustomImageGraphics}
        component={DebugCustomImageGraphics}
        options={{
          title: "Custom image graphics",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugPayContactSuccess}
        component={DebugPayContactSuccess}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugSendSuccess}
        component={DebugSendSuccess}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugMockAccounts}
        component={MockAccountsToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.mockAccounts"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugSnackbars}
        component={SnackbarsToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.snackbars"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugTransactionsAlerts}
        component={TransactionsAlertsToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.transactionsAlerts"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugTermsOfUse}
        component={TermsOfUseToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.termsOfUse"),
        }}
      />
      <Stack.Screen
        name={ScreenName.OnboardingLanguage}
        component={OnboardingStepLanguage}
        options={{
          presentation: "transparentModal",
          animation: "slide_from_bottom",
          headerShown: true,
          headerTitle: t("onboarding.stepLanguage.title"),
        }}
      />
      <Stack.Screen
        name={ScreenName.PostOnboardingDebugScreen}
        component={PostOnboardingDebugScreen}
      />
      <Stack.Screen
        name={ScreenName.DebugCameraPermissions}
        component={CameraPermissionsScreen}
        options={{ ...settingsNavConfig, title: t("settings.debug.entries.cameraPermission") }}
      />
      <Stack.Screen
        name={ScreenName.DebugPerformance}
        component={PerformanceToolScreen}
        options={{
          ...settingsNavConfig,
          title: t("settings.debug.entries.startupPerformance"),
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugQueuedDrawers}
        component={MainTestScreen}
        options={{
          ...settingsNavConfig,
          title: "QueuedDrawers",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugQueuedDrawerScreen0}
        component={EmptyScreen}
        options={{
          title: "Empty screen",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugQueuedDrawerScreen1}
        component={TestScreenWithDrawerRequestingToBeOpened}
        options={{
          title: "QueuedDrawers (Auto open)",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugQueuedDrawerScreen2}
        component={TestScreenWithDrawerForcingToBeOpened}
        options={{
          title: "QueuedDrawers (Auto force open)",
        }}
      />
      <Stack.Screen
        name={ScreenName.LargeMoverLandingPage}
        component={LargeMoverDebugLandingPage}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name={ScreenName.DebugProductTour}
        component={ProductTourScreenDebug}
        options={{
          title: "Product Tour",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugQ2WalletV4Tour}
        component={Q2WalletV4TourScreenDebug}
        options={{
          title: "Q2 Wallet V4 Tour",
        }}
      />
      <Stack.Screen
        name={ScreenName.DebugQ3WalletV4Tour}
        component={Q3WalletV4TourScreenDebug}
        options={{
          title: "Q3 Wallet V4 Tour",
        }}
      />
    </Stack.Navigator>
  );
}
