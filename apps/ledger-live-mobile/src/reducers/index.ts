import postOnboarding from "@ledgerhq/live-common/postOnboarding/reducer";
import { largeScreenUpsellModalReducer } from "@ledgerhq/live-engagement/largeScreenUpsellModal";
import postOnboardingHubDrawer from "./postOnboardingHubDrawer";
import { combineReducers, type Store } from "redux";
import { llmRTKApiReducers } from "~/context/rtkQueryApi";
import featureFlags from "@shared/feature-flags";
import { appConfigReducer } from "@shared/app-config";
import { liveConfigOverridesReducer } from "@shared/live-config-overrides";
import accounts from "./accounts";
import appstate from "./appstate";
import auth from "./auth";
import ble from "./ble";
import borrow from "./borrow";
import { countervaluesReducer } from "@features/platform-market-countervalues";
import { countervaluesExtraSessionTrackingReducer } from "./countervaluesExtraSessionTracking";
import deeplinkInstallApp from "./deeplinkInstallApp";
import dynamicContent from "./dynamicContent";
import earn from "./earn";
import genericAwarenessModal from "./genericAwarenessModal";
import backupHubFeatureIntro from "./backupHubFeatureIntro";
import productTourDrawer from "./productTourDrawer";
import history from "./history";
import inView from "./inView";
import knownDevices from "./knownDevices";
import largeMover from "./largeMover";
import market, { marketListConfigReducer } from "./market";
import { marketBannerReducer } from "./marketBanner";
import modularDrawer from "./modularDrawer";
import receiveOptionsDrawer from "./receiveOptionsDrawer";
import rebornBuyDeviceDrawer from "./rebornBuyDeviceDrawer";
import transferDrawer from "./transferDrawer";
import swapTransactionStatusDrawer from "./swapTransactionStatusDrawer";
import currencyRegionRestrictedDrawer from "./currencyRegionRestrictedDrawer";
import notifications from "./notifications";
import protect from "./protect";
import ratings from "./ratings";
import settings, { initialSettingsLanguageState } from "./settings";
import sendFlow from "./sendFlow";
import toasts from "./toast";
import trustchain from "@domain/entity-key-ring";
import type { State } from "./types";
import wallet from "./wallet";
import walletconnect from "./walletconnect";
import deviceOsUpdate from "@domain/entity-device-os-update";
import agentIntentIdentity, {
  AGENT_INTENT_IDENTITY_KEY,
} from "@domain/entity-agent-intent-identity";
import walletSync from "./walletSync";
import portfolioRefresh from "./portfolioRefresh";
import portfolioBalanceDisplay from "./portfolioBalanceDisplay";
import recoverState from "./recoverState";
import liveAppModal from "./liveAppModal";
import { identitiesSlice } from "@domain/entity-client-identity";
import { predictionsSlice } from "@domain/entity-predictions";
import settingsAssetManagement from "@domain/entity-settings-asset-management";
import settingsNotifications from "@domain/entity-settings-notifications";
import settingsPrivacy from "@features/platform-settings-privacy";
import settingsSecurity from "@domain/entity-settings-security";
import settingsLanguage, { type SettingsLanguageState } from "@features/platform-settings-language";
import settingsCurrency from "@features/platform-settings-currency";
import settingsTheme from "@features/platform-settings-theme";
import { supportedFiatsSlice } from "@domain/entity-currency-fiat";
import { payCardBalanceSlice } from "@features/flow-pay-balance/state";
import { payCardFeatureTourSlice } from "@features/flow-pay-feature-tour/state";
import { receiveVerifyHintSlice } from "@features/flow-receive/state";
import { payCardAuthSlice, payCardLoginIntroSlice } from "@features/flow-pay-card-auth/state";
import { payCardOnboardingWidgetSlice } from "@features/flow-pay-card-widget/state";
import { accountAnalyticsIntroductionSlice } from "@features/flow-account-detail-analytics-notice/state";
import { mockServerOverlaySlice } from "@features/flow-device-mock-server/state";
import { avatarSlice } from "@domain/entity-avatar";
import { contactsSlice } from "@domain/entity-contact";
import { accountDataSlice } from "@domain/entity-account-data";
import { accountReceiveNoticesSlice, accountReceivesSlice } from "@domain/entity-account-receive";
import { accountStakingSlice } from "@domain/entity-account-staking";
import { accountExistenceSlice } from "@domain/entity-account-existence";
import { accountGateSlice } from "@domain/entity-account-gate";
import { accountBalancesSlice } from "@domain/entity-account-balance";
import { accountOperationsSlice } from "@domain/entity-account-operation";
import { accountBalanceHistoriesSlice } from "@domain/entity-account-balance-history";
import { accountsSlice, discoveredAccountsSlice } from "@domain/entity-account";
import { appLockSlice } from "@features/platform-app-lock";
import type { UnknownAction } from "@reduxjs/toolkit";

export type AppStore = Store<State>;

const appReducer = combineReducers({
  accounts,
  appConfig: appConfigReducer,
  appstate,
  auth,
  ble,
  borrow,
  countervalues: countervaluesReducer,
  countervaluesExtraSessionTracking: countervaluesExtraSessionTrackingReducer,
  deeplinkInstallApp,
  dynamicContent,
  earn,
  featureFlags,
  genericAwarenessModal,
  backupHubFeatureIntro,
  productTourDrawer,
  history,
  identities: identitiesSlice.reducer,
  inView,
  knownDevices,
  largeMover,
  liveConfigOverrides: liveConfigOverridesReducer,
  market,
  marketListConfig: marketListConfigReducer,
  marketBanner: marketBannerReducer,
  modularDrawer,
  receiveOptionsDrawer,
  rebornBuyDeviceDrawer,
  transferDrawer,
  deviceOsUpdate,
  swapTransactionStatusDrawer,
  currencyRegionRestrictedDrawer,
  notifications,
  largeScreenUpsellModal: largeScreenUpsellModalReducer,
  postOnboarding,
  postOnboardingHubDrawer,
  predictions: predictionsSlice.reducer,
  protect,
  ratings,
  settings,
  settingsSecurity,
  settingsTheme,
  settingsCurrency,
  settingsLanguage: (state: SettingsLanguageState | undefined, action: UnknownAction) =>
    settingsLanguage(state ?? initialSettingsLanguageState(), action),
  settingsPrivacy,
  settingsNotifications,
  settingsAssetManagement,
  sendFlow,
  payCardBalance: payCardBalanceSlice.reducer,
  payCardFeatureTour: payCardFeatureTourSlice.reducer,
  receiveVerifyHint: receiveVerifyHintSlice.reducer,
  payCardOnboardingWidget: payCardOnboardingWidgetSlice.reducer,
  mockServerOverlay: mockServerOverlaySlice.reducer,
  payCardAuth: payCardAuthSlice.reducer,
  payCardLoginIntro: payCardLoginIntroSlice.reducer,
  accountAnalyticsIntroduction: accountAnalyticsIntroductionSlice.reducer,
  toasts,
  trustchain,
  [AGENT_INTENT_IDENTITY_KEY]: agentIntentIdentity,
  wallet,
  walletconnect,
  walletSync,
  portfolioRefresh,
  portfolioBalanceDisplay,
  recoverState,
  liveAppModal,
  supportedFiats: supportedFiatsSlice.reducer,
  contacts: contactsSlice.reducer,
  avatar: avatarSlice.reducer,
  accountData: accountDataSlice.reducer,
  accountReceives: accountReceivesSlice.reducer,
  accountReceiveNotices: accountReceiveNoticesSlice.reducer,
  accountStaking: accountStakingSlice.reducer,
  accountExistence: accountExistenceSlice.reducer,
  accountGate: accountGateSlice.reducer,
  accountBalances: accountBalancesSlice.reducer,
  accountOperations: accountOperationsSlice.reducer,
  accountBalanceHistories: accountBalanceHistoriesSlice.reducer,
  accountEntries: accountsSlice.reducer,
  discoveredAccounts: discoveredAccountsSlice.reducer,
  appLock: appLockSlice.reducer,
  ...llmRTKApiReducers,
});

// TODO: EXPORT ALL POSSIBLE ACTION TYPES AND USE ACTION<TYPES>
const rootReducer = (state: State | undefined, action: UnknownAction) => {
  return appReducer(state, action);
};

export default rootReducer;
