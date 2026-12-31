import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { accountsSelector, flattenAccountsSelector } from "~/renderer/reducers/accounts";
import {
  counterValueCurrencySelector,
  hasDismissedContactsFeatureIntroductionSelector,
} from "~/renderer/reducers/settings";
import { setHasDismissedContactsFeatureIntroduction } from "~/renderer/actions/settings";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { createKeyRingDebugSdk } from "@features/platform-key-ring/devtools";
import { useKeyRingDevToolCallbacks } from "./useKeyRingDevToolCallbacks";
import { getFirebaseConfig } from "~/firebase-setup";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import {
  useFeatureFlagsToolProps,
  usePayCardToolProps,
  useEnvDevToolProps,
  useProdToggle,
  useTrustchainDevToolProps,
  useCloudSyncDevToolProps,
  useAccountBalanceToolProps,
  useAccountStakingToolProps,
  useAccountOperationToolProps,
  useAccountBalanceHistoryToolProps,
  useAccountPortfolioToolProps,
  useAccountDescriptorToolProps,
  useAccountDataToolProps,
  useAccountSourcePortfolioToolProps,
  useAppConfigToolProps,
  useAccountNameToolProps,
  useAccountToolProps,
  useAccountReceiveToolProps,
  useAccountExistenceToolProps,
  useAccountGateToolProps,
  useMockAccountsToolProps,
  useAccountDetailToolProps,
  useReceiveToolProps,
  useCoinConfigToolProps,
  usePredictionsToolProps,
  useModularDrawerToolProps,
  useCryptoAssetsListToolProps,
  useWalletFeaturesToolProps,
  useContactsToolProps,
  type LiveAppStore,
  type PredictionsSetup,
} from "@devtools/bindings";
import { usePredictionsSetupHooks } from "@features/flow-predictions";
import { PREDICTIONS_SETUP_FAILURE_REASONS } from "@features/platform-predictions";
import type { DevToolsConfig } from "@devtools/shell";
import { useAccountDiscoveryTool } from "../../AccountDiscovery/useAccountDiscoveryTool";
import { useDevToolsRelay } from "./useDevToolsRelay";
import { useReceiveDevToolTrigger } from "./useReceiveDevToolTrigger";
import { useModularDrawerDevToolTrigger } from "./useModularDrawerDevToolTrigger";
import { useDeviceOnboardingTool } from "../../DeviceOnboarding/useDeviceOnboardingTool";
import { useIntentWalletSyncTool } from "../../IntentWalletSync/useIntentWalletSyncTool";
import { keyRingDeviceBridge } from "LLD/features/WalletSync/keyRingDeviceBridge";
import { useAppTogglesTool } from "../../AppToggles/useAppTogglesTool";
import { useLogsTool } from "../../AppLogs/useLogsTool";
import { useToastsTool } from "../../Toasts/useToastsTool";
import { useAccountDataRecorder } from "../../accountDataRecorder";
import { getPortfolioServiceUrl } from "~/config/portfolioService";
import { getStoreValue, setStoreValue } from "~/renderer/store";

const getLiveConfigValue = (key: string): unknown => LiveConfig.getValueByKey(key);
const getLiveConfigDefaultValue = (key: string): unknown => LiveConfig.getDefaultValueByKey(key);
const LIVE_APP_STORE: LiveAppStore = { get: getStoreValue, set: setStoreValue };

type DevToolsScreenInput = Readonly<{ onCloseOverride?: () => void; isInOwnWindow: boolean }>;

export function useDevToolsScreenViewModel({
  onCloseOverride,
  isInOwnWindow,
}: DevToolsScreenInput) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { state: locationState } = useLocation();
  const dispatch = useDispatch();
  const baseFeatureFlagsToolProps = useFeatureFlagsToolProps();
  const featureFlagsToolProps = useMemo(
    () => ({ ...baseFeatureFlagsToolProps, firebaseProject: getFirebaseConfig().projectId }),
    [baseFeatureFlagsToolProps],
  );
  const payCardToolProps = usePayCardToolProps();
  const envToolProps = useEnvDevToolProps();
  const appConfigToolProps = useAppConfigToolProps();
  const liveConfigKeys = useMemo(() => Object.keys(LiveConfig.instance.config), []);
  const coinConfigToolProps = useCoinConfigToolProps({
    keys: liveConfigKeys,
    getValueByKey: getLiveConfigValue,
    getDefaultValueByKey: getLiveConfigDefaultValue,
  });
  const prodToggle = useProdToggle();
  const relay = useDevToolsRelay();

  const createTrustchainSdk = useCallback<Parameters<typeof useTrustchainDevToolProps>[0]>(
    ({ trustchainApiBaseUrl }) =>
      createKeyRingDebugSdk({
        mock: false,
        instanceName: "DevTools",
        apiBaseUrl: trustchainApiBaseUrl,
        deviceBridge: keyRingDeviceBridge,
      }),
    [],
  );

  const createCloudSyncSdk = useCallback<Parameters<typeof useCloudSyncDevToolProps>[0]>(
    ({ trustchainApiBaseUrl }) =>
      createKeyRingDebugSdk({
        mock: false,
        instanceName: "DevTools",
        apiBaseUrl: trustchainApiBaseUrl,
        deviceBridge: keyRingDeviceBridge,
      }),
    [],
  );

  const { onTrustchainChange, onMemberCredentialsChange } = useKeyRingDevToolCallbacks();

  const trustchainToolProps = useTrustchainDevToolProps(
    createTrustchainSdk,
    prodToggle.trustchainApiBaseUrl,
    onTrustchainChange,
    onMemberCredentialsChange,
  );

  const cloudSyncToolProps = useCloudSyncDevToolProps(
    createCloudSyncSdk,
    prodToggle.cloudSyncApiBaseUrl,
    prodToggle.trustchainApiBaseUrl,
  );
  const deviceOnboardingProps = useDeviceOnboardingTool();
  const accountDescriptorToolProps = useAccountDescriptorToolProps();
  const accountBalanceToolProps = useAccountBalanceToolProps();
  const accountStakingToolProps = useAccountStakingToolProps();
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const accountOperationToolProps = useAccountOperationToolProps(counterValueCurrency.ticker);
  const accountBalanceHistoryToolProps = useAccountBalanceHistoryToolProps(
    counterValueCurrency.ticker,
  );
  const accountPortfolioToolProps = useAccountPortfolioToolProps({
    serviceUrl: getPortfolioServiceUrl(),
  });
  const accountDataRecorder = useAccountDataRecorder();
  const accountDataToolProps = useAccountDataToolProps(accountDataRecorder);
  const accountSourcePortfolioToolProps = useAccountSourcePortfolioToolProps({
    serviceUrl: getPortfolioServiceUrl(),
    recorder: accountDataRecorder,
  });
  const legacyAccounts = useSelector(accountsSelector);
  const accountNameToolProps = useAccountNameToolProps(legacyAccounts);
  const accountReceiveToolProps = useAccountReceiveToolProps();
  const accountExistenceToolProps = useAccountExistenceToolProps();
  const accountGateToolProps = useAccountGateToolProps();
  const mockAccountsToolProps = useMockAccountsToolProps(accountDataRecorder);
  const accountDetailToolProps = useAccountDetailToolProps();
  const receiveToolProps = useReceiveToolProps(useReceiveDevToolTrigger());
  const modularDrawerToolProps = useModularDrawerToolProps(
    "lldModularDrawer",
    useModularDrawerDevToolTrigger(),
  );
  const cryptoAssetsListToolProps = useCryptoAssetsListToolProps();
  const predictionsSetupHooks = usePredictionsSetupHooks();
  const predictionsSetup = useMemo<PredictionsSetup>(
    () => ({ hooks: predictionsSetupHooks, failureReasons: PREDICTIONS_SETUP_FAILURE_REASONS }),
    [predictionsSetupHooks],
  );
  const walletFeaturesToolProps = useWalletFeaturesToolProps("lwdWallet40");
  const flatAccounts = useSelector(flattenAccountsSelector);
  const contactsIntroductionDismissed = useSelector(
    hasDismissedContactsFeatureIntroductionSelector,
  );
  const setContactsIntroductionDismissed = useCallback(
    (dismissed: boolean) => dispatch(setHasDismissedContactsFeatureIntroduction(dismissed)),
    [dispatch],
  );
  const contactsToolProps = useContactsToolProps("desktop", {
    accounts: flatAccounts,
    introductionDismissed: contactsIntroductionDismissed,
    setIntroductionDismissed: setContactsIntroductionDismissed,
  });
  const predictionsToolProps = usePredictionsToolProps(LIVE_APP_STORE, predictionsSetup);
  const intentWalletSync = useIntentWalletSyncTool();
  const appTogglesToolProps = useAppTogglesTool();
  const logsToolProps = useLogsTool();
  const toastsToolProps = useToastsTool();
  const accountDiscovery = useAccountDiscoveryTool();
  const accountToolProps = useAccountToolProps({
    name: accountNameToolProps,
    balance: accountBalanceToolProps,
    staking: accountStakingToolProps,
    operation: accountOperationToolProps,
    balanceHistory: accountBalanceHistoryToolProps,
    receive: accountReceiveToolProps,
    existence: accountExistenceToolProps,
    gate: accountGateToolProps,
  });

  const config: DevToolsConfig = useMemo(
    () => [
      { id: "feature-flags", config: featureFlagsToolProps },
      { id: "env", config: envToolProps },
      { id: "app-config", config: appConfigToolProps },
      { id: "coin-config", config: coinConfigToolProps },
      { id: "pay-card", config: payCardToolProps },
      { id: "trustchain", config: trustchainToolProps },
      { id: "cloud-sync", config: cloudSyncToolProps },
      { id: "device-onboarding", config: deviceOnboardingProps },
      { id: "account", config: accountToolProps },
      { id: "account-data", config: accountDataToolProps },
      { id: "account-source-portfolio", config: accountSourcePortfolioToolProps },
      { id: "account-descriptor", config: accountDescriptorToolProps },
      { id: "account-discovery", config: accountDiscovery.toolProps },
      { id: "account-balance", config: accountBalanceToolProps },
      { id: "account-staking", config: accountStakingToolProps },
      { id: "account-operation", config: accountOperationToolProps },
      { id: "account-balance-history", config: accountBalanceHistoryToolProps },
      { id: "account-name", config: accountNameToolProps },
      { id: "account-receive", config: accountReceiveToolProps },
      { id: "account-existence", config: accountExistenceToolProps },
      { id: "account-gate", config: accountGateToolProps },
      { id: "account-portfolio", config: accountPortfolioToolProps },
      { id: "mock-accounts", config: mockAccountsToolProps },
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
      { id: "toasts", config: toastsToolProps },
    ],
    [
      featureFlagsToolProps,
      envToolProps,
      appConfigToolProps,
      coinConfigToolProps,
      payCardToolProps,
      trustchainToolProps,
      cloudSyncToolProps,
      deviceOnboardingProps,
      accountToolProps,
      accountDescriptorToolProps,
      accountBalanceToolProps,
      accountStakingToolProps,
      accountOperationToolProps,
      accountBalanceHistoryToolProps,
      accountPortfolioToolProps,
      accountDataToolProps,
      accountSourcePortfolioToolProps,
      accountNameToolProps,
      accountReceiveToolProps,
      accountExistenceToolProps,
      accountGateToolProps,
      mockAccountsToolProps,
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
      toastsToolProps,
      accountDiscovery.toolProps,
    ],
  );

  const requestedToolId = isInOwnWindow ? null : searchParams.get("tool");
  const [initialToolId, setInitialToolId] = useState(
    () => config.find(tool => tool.id === requestedToolId)?.id,
  );

  useEffect(() => {
    if (requestedToolId === null) return;
    setInitialToolId(config.find(tool => tool.id === requestedToolId)?.id);
    setSearchParams(
      params => {
        params.delete("tool");
        return params;
      },
      { replace: true, state: locationState },
    );
  }, [config, requestedToolId, setSearchParams, locationState]);

  const navigateBack = useCallback(() => navigate(-1), [navigate]);
  const onClose = isInOwnWindow ? undefined : (onCloseOverride ?? navigateBack);

  return {
    config,
    initialToolId,
    onClose,
    relayPanel: relay && {
      transport: relay.wire.transport,
      hubUrl: relay.wireState.hubUrl,
      setHubUrl: relay.wire.setHubUrl,
      role: relay.wireState.role,
    },
    intentWalletSyncRun: intentWalletSync.run,
    onIntentWalletSyncRunCancelled: intentWalletSync.onRunCancelled,
    accountDiscoveryRun: accountDiscovery.run,
    onAccountDiscoveryRunCancelled: accountDiscovery.onRunCancelled,
    onAccountDiscoveryRunFailed: accountDiscovery.onRunFailed,
  };
}
