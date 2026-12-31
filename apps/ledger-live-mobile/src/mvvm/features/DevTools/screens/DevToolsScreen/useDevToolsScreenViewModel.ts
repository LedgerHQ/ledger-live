import { useCallback, useMemo } from "react";
import { StackActions, useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type {
  NativeStackNavigationOptions,
  NativeStackNavigationProp,
} from "@react-navigation/native-stack";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { getApp } from "@react-native-firebase/app";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getStackNavigationConfigV4 } from "LLM/components/Navigation";
import {
  useFeatureFlagsToolProps,
  usePayCardToolProps,
  useEnvDevToolProps,
  useAppConfigToolProps,
  useCoinConfigToolProps,
  useAccountDetailToolProps,
  useReceiveToolProps,
  usePredictionsToolProps,
  useModularDrawerToolProps,
  useCryptoAssetsListToolProps,
  useWalletFeaturesToolProps,
  useContactsToolProps,
  type LiveAppStore,
  type WalletFeaturesToolActions,
  type PredictionsSetup,
} from "@devtools/bindings";
import { usePredictionsSetupHooks } from "@features/flow-predictions";
import { PREDICTIONS_SETUP_FAILURE_REASONS } from "@features/platform-predictions";
import type { DevToolsConfig } from "@devtools/shell";
import { openHostedUrlInSecureBrowser } from "@features/flow-pay-card-auth";
import { useCurrenciesByIds } from "@features/platform-currencies";
import { BAANX_LEDGER_CURRENCY_IDS } from "@domain/entity-card-asset-mapping";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-mobile";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type { StackNavigatorRoute } from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { BASE_NAVIGATOR_ID, NavigatorName, ScreenName } from "~/const";
import { useDispatch, useSelector } from "~/context/hooks";
import { setHasDismissedContactsFeatureIntroduction } from "~/actions/settings";
import { flattenAccountsSelector } from "~/reducers/accounts";
import { knownDevicesSelector } from "~/reducers/knownDevices";
import { hasDismissedContactsFeatureIntroductionSelector } from "~/reducers/settings";
import { navigateToPayTab } from "LLM/features/PayTab/utils/navigateToPayTab";
import { PAY_TAB_DEEP_LINK } from "~/navigation/deeplinks/payTabDeepLink";
import { useDeviceOnboardingTool } from "../../DeviceOnboarding/useDeviceOnboardingTool";
import { useIntentWalletSyncTool } from "../../IntentWalletSync/useIntentWalletSyncTool";
import { useAppTogglesTool } from "../../AppToggles/useAppTogglesTool";
import { useLogsTool } from "../../AppLogs/useLogsTool";
import { useOfferSync } from "../../../DeviceOnboarding/hooks/useOfferSync";
import { useDevToolsRelay } from "./useDevToolsRelay";
import { useReceiveDevToolTrigger } from "./useReceiveDevToolTrigger";
import { useModularDrawerDevToolTrigger } from "./useModularDrawerDevToolTrigger";
import { getStoreValue, setStoreValue } from "~/store";

const LIVE_APP_STORE: LiveAppStore = { get: getStoreValue, set: setStoreValue };

type BaseNavigation = NativeStackNavigationProp<
  BaseNavigatorStackParamList,
  keyof BaseNavigatorStackParamList,
  typeof BASE_NAVIGATOR_ID
>;

type DevToolsRoute = StackNavigatorRoute<SettingsNavigatorStackParamList, ScreenName.DebugDevTools>;

const getLiveConfigValue = (key: string): unknown => LiveConfig.getValueByKey(key);
const getLiveConfigDefaultValue = (key: string): unknown => LiveConfig.getDefaultValueByKey(key);

export function useDevToolsScreenViewModel() {
  const navigation = useNavigation<BaseNavigation>();
  const tabNavigation = navigation.getParent(BASE_NAVIGATOR_ID) ?? navigation;
  const initialToolId = useRoute<DevToolsRoute>().params?.toolId;
  const baseFeatureFlagsProps = useFeatureFlagsToolProps();
  const featureFlagsProps = useMemo(
    () => ({ ...baseFeatureFlagsProps, firebaseProject: getApp().options.projectId }),
    [baseFeatureFlagsProps],
  );

  const onNavigateToPortfolio = useCallback(() => {
    tabNavigation.dispatch(
      StackActions.replace(NavigatorName.Main, {
        screen: NavigatorName.Portfolio,
        params: { screen: ScreenName.Portfolio },
      }),
    );
  }, [tabNavigation]);

  const onNavigateToPayTab = useCallback(() => navigateToPayTab(tabNavigation), [tabNavigation]);
  const onNavigateToPaySuccess = useCallback(() => {
    navigation.navigate(NavigatorName.Settings, {
      screen: ScreenName.DebugPayContactSuccess,
    });
  }, [navigation]);
  const onNavigateToPaySuccessMe = useCallback(() => {
    navigation.navigate(NavigatorName.Settings, {
      screen: ScreenName.DebugPayContactSuccess,
      params: { recipient: "me" },
    });
  }, [navigation]);
  const onNavigateToSendSuccess = useCallback(() => {
    navigation.navigate(NavigatorName.Settings, {
      screen: ScreenName.DebugSendSuccess,
    });
  }, [navigation]);

  const openSecureBrowser = useCallback(async (url: string) => {
    const result = await openHostedUrlInSecureBrowser(url, PAY_TAB_DEEP_LINK);
    return result.type === "success" ? `redirected to ${result.url}` : "dismissed";
  }, []);

  const currencies = useCurrenciesByIds(BAANX_LEDGER_CURRENCY_IDS);

  const boundPayCard = usePayCardToolProps({
    platform: "native",
    openPayTab: onNavigateToPayTab,
    openSecureBrowser,
    currencies,
  });

  const payCardToolProps = useMemo(
    () => ({
      ...boundPayCard,
      onNavigateToPortfolio,
      onNavigateToPayTab,
      onNavigateToPaySuccess,
      onNavigateToPaySuccessMe,
      onNavigateToSendSuccess,
    }),
    [
      boundPayCard,
      onNavigateToPortfolio,
      onNavigateToPayTab,
      onNavigateToPaySuccess,
      onNavigateToPaySuccessMe,
      onNavigateToSendSuccess,
    ],
  );
  const envToolProps = useEnvDevToolProps();
  const appConfigToolProps = useAppConfigToolProps();
  const liveConfigKeys = useMemo(() => Object.keys(LiveConfig.instance.config), []);
  const coinConfigToolProps = useCoinConfigToolProps({
    keys: liveConfigKeys,
    getValueByKey: getLiveConfigValue,
    getDefaultValueByKey: getLiveConfigDefaultValue,
  });
  const accountDetailToolProps = useAccountDetailToolProps();
  const receiveToolProps = useReceiveToolProps(useReceiveDevToolTrigger());
  const modularDrawerToolProps = useModularDrawerToolProps(
    "llmModularDrawer",
    useModularDrawerDevToolTrigger(),
  );
  const cryptoAssetsListToolProps = useCryptoAssetsListToolProps();
  const predictionsSetupHooks = usePredictionsSetupHooks();
  const predictionsSetup = useMemo<PredictionsSetup>(
    () => ({ hooks: predictionsSetupHooks, failureReasons: PREDICTIONS_SETUP_FAILURE_REASONS }),
    [predictionsSetupHooks],
  );
  const walletFeaturesActions = useMemo<WalletFeaturesToolActions>(
    () => [
      {
        id: "asset-detail",
        label: "Open Asset Detail (Bitcoin)",
        run: () =>
          navigation.navigate(NavigatorName.AssetDetail, {
            screen: ScreenName.AssetDetail,
            params: { currencyId: "bitcoin" },
          }),
      },
    ],
    [navigation],
  );
  const walletFeaturesToolProps = useWalletFeaturesToolProps("lwmWallet40", walletFeaturesActions);
  const dispatch = useDispatch();
  const flatAccounts = useSelector(flattenAccountsSelector);
  const contactsIntroductionDismissed = useSelector(
    hasDismissedContactsFeatureIntroductionSelector,
  );
  const setContactsIntroductionDismissed = useCallback(
    (dismissed: boolean) => dispatch(setHasDismissedContactsFeatureIntroduction(dismissed)),
    [dispatch],
  );
  const contactsToolProps = useContactsToolProps("mobile", {
    accounts: flatAccounts,
    introductionDismissed: contactsIntroductionDismissed,
    setIntroductionDismissed: setContactsIntroductionDismissed,
  });
  const predictionsToolProps = usePredictionsToolProps(LIVE_APP_STORE, predictionsSetup);
  const dmk = useDeviceManagementKit();
  const knownDevices = useSelector(knownDevicesSelector);
  const offerSync = useOfferSync();
  const deviceOnboardingProps = useDeviceOnboardingTool({
    dmk,
    knownDevices,
    offerSync,
    navigateOnExit: false,
  });
  const intentWalletSync = useIntentWalletSyncTool();
  const appTogglesToolProps = useAppTogglesTool();
  const logsToolProps = useLogsTool();
  const { theme } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const relay = useDevToolsRelay();

  const config: DevToolsConfig = useMemo(
    () => [
      { id: "feature-flags", config: featureFlagsProps },
      { id: "env", config: envToolProps },
      { id: "app-config", config: appConfigToolProps },
      { id: "coin-config", config: coinConfigToolProps },
      { id: "pay-card", config: payCardToolProps },
      { id: "device-onboarding", config: deviceOnboardingProps },
      { id: "account-detail", config: accountDetailToolProps },
      { id: "receive", config: receiveToolProps },
      { id: "modular-drawer", config: modularDrawerToolProps },
      { id: "crypto-assets-list", config: cryptoAssetsListToolProps },
      { id: "wallet-features", config: walletFeaturesToolProps },
      { id: "contacts", config: contactsToolProps },
      { id: "predictions", config: predictionsToolProps },
      { id: "intent-wallet-sync", config: intentWalletSync.toolProps },
      { id: "app-toggles", config: appTogglesToolProps },
      { id: "logs", config: logsToolProps },
    ],
    [
      featureFlagsProps,
      envToolProps,
      appConfigToolProps,
      coinConfigToolProps,
      payCardToolProps,
      deviceOnboardingProps,
      accountDetailToolProps,
      receiveToolProps,
      modularDrawerToolProps,
      cryptoAssetsListToolProps,
      walletFeaturesToolProps,
      contactsToolProps,
      predictionsToolProps,
      intentWalletSync.toolProps,
      appTogglesToolProps,
      logsToolProps,
    ],
  );

  const screenOptions: NativeStackNavigationOptions = useMemo(() => {
    const navConfig = getStackNavigationConfigV4(theme);
    return {
      ...navConfig,
      contentStyle: [navConfig.contentStyle, { paddingBottom: bottom }],
    };
  }, [theme, bottom]);

  return {
    config,
    initialToolId,
    screenOptions,
    relayPanel: relay && {
      transport: relay.wire.transport,
      hubUrl: relay.wireState.hubUrl,
      setHubUrl: relay.wire.setHubUrl,
      role: relay.wireState.role,
    },
    intentWalletSyncRun: intentWalletSync.run,
    onIntentWalletSyncRunCancelled: intentWalletSync.onRunCancelled,
  };
}
