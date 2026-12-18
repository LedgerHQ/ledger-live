import { combineReducers } from "redux";
import featureFlags, { type FeatureFlagsState } from "@shared/feature-flags";
import { appConfigReducer, type AppConfigState } from "@shared/app-config";
import accounts, { AccountsState } from "./accounts";
import application, { ApplicationState } from "./application";
import devices, { DevicesState } from "./devices";
import dynamicContent, { DynamicContentState } from "./dynamicContent";
import history, { HistoryState } from "./history";
import modals, { ModalsState } from "./modals";
import UI, { UIState } from "./UI";
import settings, { SettingsState, initialSettingsLanguageState } from "./settings";
import { PostOnboardingState } from "@ledgerhq/types-live";
import postOnboarding from "@ledgerhq/live-common/postOnboarding/reducer";
import market, { MarketState } from "./market";
import marketBanner, { MarketBannerState } from "./marketBanner";
import wallet from "./wallet";
import type { WalletState } from "./wallet";
import walletSync, { WalletSyncState } from "./walletSync";
import trustchain from "./trustchain";
import { TrustchainStore } from "@ledgerhq/ledger-key-ring-protocol/store";
import { getEnv } from "@shared/env";
import {
  countervaluesReducer,
  type CountervaluesStoreState,
} from "@features/platform-market-countervalues";
import modularDialog, { ModularDialogState } from "./modularDialog";
import sendFlow, { SendFlowState } from "./sendFlow";
import onboarding, { OnboardingState } from "./onboarding";
import { lldRTKApiReducers, LLDRTKApiState } from "./rtkQueryApi";
import { accountAliasSlice, type AccountAliasState } from "@domain/entity-account-alias";
import agentIntentIdentityReducer, {
  AGENT_INTENT_IDENTITY_KEY,
  redactAgentIntentIdentityAction,
  type AgentIntentIdentityState,
} from "@domain/entity-agent-intent-identity";
import { identitiesSlice, type IdentitiesState } from "@domain/entity-client-identity";
import { predictionsSlice, type PredictionsState } from "@domain/entity-predictions";
import settingsAssetManagement, {
  settingsAssetManagementInitialState,
  type SettingsAssetManagementState,
} from "@domain/entity-settings-asset-management";
import settingsPrivacy, {
  settingsPrivacyInitialState,
  type SettingsPrivacyState,
} from "@features/platform-settings-privacy";
import settingsCurrency, {
  settingsCurrencyInitialState,
  type SettingsCurrencyState,
} from "@features/platform-settings-currency";
import settingsLanguage, { type SettingsLanguageState } from "@features/platform-settings-language";
import settingsTheme, {
  settingsThemeInitialState,
  type SettingsThemeState,
} from "@features/platform-settings-theme";
import settingsSecurity, {
  settingsSecurityInitialState,
  type SettingsSecurityState,
} from "@domain/entity-settings-security";
import { restoreDebugSettings } from "../actions/debugSettings";
import { supportedFiatsSlice, type SupportedFiatsState } from "@domain/entity-currency-fiat";
import { contactsSlice, type ContactsState } from "@domain/entity-contact";
import { deviceOsUpdateSlice, type DeviceOsUpdateState } from "@domain/entity-device-os-update";
import { accountDataSlice, type AccountDataState } from "@domain/entity-account-data";
import { accountReceivesSlice, type AccountReceivesState } from "@domain/entity-account-receive";
import { accountStakingSlice, type AccountStakingState } from "@domain/entity-account-staking";
import {
  accountExistenceSlice,
  type AccountExistenceState,
} from "@domain/entity-account-existence";
import { accountGateSlice, type AccountGateState } from "@domain/entity-account-gate";
import {
  accountModuleDataSlice,
  type AccountModuleDataState,
} from "@features/platform-coin-modules";
import { accountBalancesSlice, type AccountBalancesState } from "@domain/entity-account-balance";
import {
  accountOperationsSlice,
  accountPendingOperationsSlice,
  type AccountOperationsState,
  type AccountPendingOperationsState,
} from "@domain/entity-account-operation";
import {
  accountBalanceHistoriesSlice,
  type AccountBalanceHistoriesState,
} from "@domain/entity-account-balance-history";
import {
  accountsSlice,
  discoveredAccountsSlice,
  type AccountsState as AccountEntriesState,
  type DiscoveredAccountsState,
} from "@domain/entity-account";
import {
  largeScreenUpsellModalSlice,
  type LargeScreenUpsellModalState,
} from "@features/flow-large-screen-upsell";
import { payCardBalanceSlice, type PayCardBalanceState } from "@features/flow-pay-balance/state";
import {
  accountAnalyticsIntroductionSlice,
  type AccountAnalyticsIntroductionState,
} from "@features/flow-account-detail-analytics-notice/state";
import {
  payCardFeatureTourSlice,
  type PayCardFeatureTourState,
} from "@features/flow-pay-feature-tour/state";
import {
  receiveAddressDialogSlice,
  receiveVerifyHintSlice,
  type ReceiveAddressDialogState,
  type ReceiveVerifyHintState,
} from "@features/flow-receive/state";
import {
  payCardAuthSlice,
  payCardLoginIntroSlice,
  type PayCardAuthState,
  type PayCardLoginIntroState,
} from "@features/flow-pay-card-auth/state";
import {
  payCardOnboardingWidgetSlice,
  type PayCardOnboardingWidgetState,
} from "@features/flow-pay-card-widget/state";
import type { PayloadAction, UnknownAction } from "@reduxjs/toolkit";
import dialogs, { DialogsState } from "./dialogs";
import dialogsWithData, { DialogsWithDataState } from "./dialogsWithData";
import ptxInfoDialog, { PtxInfoDialogState } from "./ptxInfoDialog";
import actionDialog, { ActionDialogState } from "./actionDialog";
import actionMenuDialog, { ActionMenuDialogState } from "./actionMenuDialog";
import liveAppModal, { LiveAppModalState } from "./liveAppModal";
import syncRefresh, { SyncRefreshState } from "./syncRefresh";
import shieldedSyncSubscriptions, {
  ShieldedSyncSubscriptionsState,
} from "./shieldedSyncSubscriptions";
import countervaluesExtraTracking, {
  CountervaluesExtraTrackingState,
} from "./countervaluesExtraTracking";
import { recoverStateReducer, RecoverStateSliceState } from "./recoverState";
import genericAwarenessModal, {
  GenericAwarenessModalSliceState,
} from "./genericAwarenessModalSlice";
import {
  liveConfigOverridesReducer as liveConfigOverrides,
  type LiveConfigOverridesState,
} from "@shared/live-config-overrides";
import knownDevices, { KnownDevicesState } from "./knownDevices";

export type State = LLDRTKApiState & {
  accountAliases: AccountAliasState;
  accounts: AccountsState;
  appConfig: AppConfigState;
  application: ApplicationState;
  countervalues: CountervaluesStoreState;
  devices: DevicesState;
  dynamicContent: DynamicContentState;
  featureFlags: FeatureFlagsState;
  history: HistoryState;
  identities: IdentitiesState;
  market: MarketState;
  marketBanner: MarketBannerState;
  modals: ModalsState;
  modularDialog: ModularDialogState;
  sendFlow: SendFlowState;
  onboarding: OnboardingState;
  postOnboarding: PostOnboardingState;
  predictions: PredictionsState;
  settings: SettingsState;
  settingsAssetManagement: SettingsAssetManagementState;
  settingsPrivacy: SettingsPrivacyState;
  settingsSecurity: SettingsSecurityState;
  settingsCurrency: SettingsCurrencyState;
  settingsLanguage: SettingsLanguageState;
  settingsTheme: SettingsThemeState;
  trustchain: TrustchainStore;
  [AGENT_INTENT_IDENTITY_KEY]: AgentIntentIdentityState;
  UI: UIState;
  wallet: WalletState;
  walletSync: WalletSyncState;
  dialogs: DialogsState;
  dialogsWithData: DialogsWithDataState;
  ptxInfoDialog: PtxInfoDialogState;
  actionDialog: ActionDialogState;
  actionMenuDialog: ActionMenuDialogState;
  liveAppModal: LiveAppModalState;
  syncRefresh: SyncRefreshState;
  shieldedSyncSubscriptions: ShieldedSyncSubscriptionsState;
  countervaluesExtraTracking: CountervaluesExtraTrackingState;
  recoverState: RecoverStateSliceState;
  genericAwarenessModal: GenericAwarenessModalSliceState;
  liveConfigOverrides: LiveConfigOverridesState;
  knownDevices: KnownDevicesState;
  supportedFiats: SupportedFiatsState;
  contacts: ContactsState;
  deviceOsUpdate: DeviceOsUpdateState;
  accountData: AccountDataState;
  accountReceives: AccountReceivesState;
  accountStaking: AccountStakingState;
  accountExistence: AccountExistenceState;
  accountGate: AccountGateState;
  accountBalances: AccountBalancesState;
  accountOperations: AccountOperationsState;
  accountPendingOperations: AccountPendingOperationsState;
  accountModuleData: AccountModuleDataState;
  accountBalanceHistories: AccountBalanceHistoriesState;
  accountEntries: AccountEntriesState;
  discoveredAccounts: DiscoveredAccountsState;
  largeScreenUpsellModal: LargeScreenUpsellModalState;
  payCardBalance: PayCardBalanceState;
  accountAnalyticsIntroduction: AccountAnalyticsIntroductionState;
  payCardFeatureTour: PayCardFeatureTourState;
  receiveVerifyHint: ReceiveVerifyHintState;
  receiveAddressDialog: ReceiveAddressDialogState;
  payCardOnboardingWidget: PayCardOnboardingWidgetState;
  payCardAuth: PayCardAuthState;
  payCardLoginIntro: PayCardLoginIntroState;
};

const appReducer = combineReducers({
  accountAliases: accountAliasSlice.reducer,
  accounts,
  appConfig: appConfigReducer,
  application,
  countervalues: countervaluesReducer,
  devices,
  dynamicContent,
  featureFlags,
  history,
  identities: identitiesSlice.reducer,
  modals,
  modularDialog,
  sendFlow,
  settings,
  settingsAssetManagement: (
    state: SettingsAssetManagementState | undefined,
    action: UnknownAction,
  ) =>
    restoreDebugSettings.match(action)
      ? settingsAssetManagementInitialState
      : settingsAssetManagement(state, action),
  settingsPrivacy: (state: SettingsPrivacyState | undefined, action: UnknownAction) =>
    restoreDebugSettings.match(action)
      ? settingsPrivacyInitialState
      : settingsPrivacy(state, action),
  settingsCurrency: (state: SettingsCurrencyState | undefined, action: UnknownAction) =>
    restoreDebugSettings.match(action)
      ? settingsCurrencyInitialState
      : settingsCurrency(state, action),
  settingsLanguage: (state: SettingsLanguageState | undefined, action: UnknownAction) =>
    settingsLanguage(
      restoreDebugSettings.match(action)
        ? initialSettingsLanguageState()
        : (state ?? initialSettingsLanguageState()),
      action,
    ),
  settingsTheme: (state: SettingsThemeState | undefined, action: UnknownAction) =>
    restoreDebugSettings.match(action) ? settingsThemeInitialState : settingsTheme(state, action),
  settingsSecurity: (state: SettingsSecurityState | undefined, action: UnknownAction) =>
    restoreDebugSettings.match(action)
      ? settingsSecurityInitialState
      : settingsSecurity(state, action),
  UI,
  onboarding,
  postOnboarding,
  predictions: predictionsSlice.reducer,
  market,
  marketBanner,
  wallet,
  walletSync,
  trustchain,
  [AGENT_INTENT_IDENTITY_KEY]: agentIntentIdentityReducer,
  dialogs,
  dialogsWithData,
  ptxInfoDialog,
  actionDialog,
  actionMenuDialog,
  liveAppModal,
  syncRefresh,
  shieldedSyncSubscriptions,
  countervaluesExtraTracking,
  recoverState: recoverStateReducer,
  genericAwarenessModal,
  liveConfigOverrides,
  knownDevices,
  supportedFiats: supportedFiatsSlice.reducer,
  contacts: contactsSlice.reducer,
  deviceOsUpdate: deviceOsUpdateSlice.reducer,
  accountData: accountDataSlice.reducer,
  accountReceives: accountReceivesSlice.reducer,
  accountStaking: accountStakingSlice.reducer,
  accountExistence: accountExistenceSlice.reducer,
  accountGate: accountGateSlice.reducer,
  accountBalances: accountBalancesSlice.reducer,
  accountOperations: accountOperationsSlice.reducer,
  accountPendingOperations: accountPendingOperationsSlice.reducer,
  accountModuleData: accountModuleDataSlice.reducer,
  accountBalanceHistories: accountBalanceHistoriesSlice.reducer,
  accountEntries: accountsSlice.reducer,
  discoveredAccounts: discoveredAccountsSlice.reducer,
  largeScreenUpsellModal: largeScreenUpsellModalSlice.reducer,
  payCardBalance: payCardBalanceSlice.reducer,
  accountAnalyticsIntroduction: accountAnalyticsIntroductionSlice.reducer,
  payCardFeatureTour: payCardFeatureTourSlice.reducer,
  receiveVerifyHint: receiveVerifyHintSlice.reducer,
  receiveAddressDialog: receiveAddressDialogSlice.reducer,
  payCardOnboardingWidget: payCardOnboardingWidgetSlice.reducer,
  payCardAuth: payCardAuthSlice.reducer,
  payCardLoginIntro: payCardLoginIntroSlice.reducer,
  ...lldRTKApiReducers,
  ...(getEnv("PLAYWRIGHT_RUN") && {
    lastAction: (_: unknown, action: PayloadAction) => redactAgentIntentIdentityAction(action),
  }),
});

const rootReducer = (state: State | undefined, action: UnknownAction) => {
  return appReducer(state, action);
};

export default rootReducer;
