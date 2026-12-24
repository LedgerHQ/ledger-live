import type { SettingsCurrencyState } from "@features/platform-settings-currency";
import type { SettingsLanguageState } from "@features/platform-settings-language";
import type { SettingsThemeState } from "@features/platform-settings-theme";
import type { SettingsAssetManagementState } from "@domain/entity-settings-asset-management";
import type { SettingsPrivacyState } from "@features/platform-settings-privacy";
import type { SettingsNotificationsState } from "@domain/entity-settings-notifications";
import type { SettingsSecurityState } from "@domain/entity-settings-security";
import type { Account, DeviceInfo, DeviceModelInfo, PortfolioRange } from "@ledgerhq/types-live";
import type { FeatureFlagsState } from "@shared/feature-flags";
import type { LiveConfigOverridesState } from "@shared/live-config-overrides";
import type { AppConfigState } from "@shared/app-config";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { ActionDialogParams } from "@ledgerhq/live-common/wallet-api/validation/actionDialogParams";
import type { DeviceModelId } from "@ledgerhq/devices";
import type { Currency } from "@domain/entity-currency";
import type { Unit } from "@domain/entity-currency-unit";
import { MarketListRequestParams } from "@ledgerhq/live-common/market/utils/types";
import type { MarketListCategory } from "@ledgerhq/live-common/market/utils/category";
import { PostOnboardingState } from "@ledgerhq/types-live";
import type { LargeScreenUpsellModalState } from "@ledgerhq/live-engagement/largeScreenUpsellModal";
import type { PredictionsState } from "@domain/entity-predictions";
import type { DataOfUser, NotificationPromptTarget } from "LLM/features/NotificationsPrompt/types";
import type { RatingsHappyMoment, RatingsDataOfUser } from "../logic/ratings";
import {
  WalletContentCard,
  AssetContentCard,
  NotificationContentCard,
  CategoryContentCard,
  BrazeContentCard,
  LandingPageStickyCtaContentCard,
} from "../dynamicContent/types";
import { ProtectStateNumberEnum } from "../components/ServicesWidget/types";
import { ImageType } from "../components/CustomImage/types";
import type { WalletState } from "./wallet";
import type { KeyRingState } from "@domain/entity-key-ring";
import type {
  AGENT_INTENT_IDENTITY_KEY,
  AgentIntentIdentityState,
} from "@domain/entity-agent-intent-identity";
import { Steps } from "LLM/features/WalletSync/types/Activation";
import type { BorrowState } from "./borrow";
import type { CountervaluesStoreState } from "@features/platform-market-countervalues";
import type { TrackingPair } from "@domain/entity-market-countervalues";
import type { ToastState } from "./toast";
import type { ModularDrawerState } from "./modularDrawer";
import type { LLMRTKApiState } from "~/context/rtkQueryApi";
import type { SupportedFiatsState } from "@domain/entity-currency-fiat";
import type { StoredAvatar } from "@domain/entity-avatar";
import type { ContactsState } from "@domain/entity-contact";
import type { AccountDataState } from "@domain/entity-account-data";
import type {
  AccountReceiveNoticesState,
  AccountReceivesState,
} from "@domain/entity-account-receive";
import type { AccountStakingState } from "@domain/entity-account-staking";
import type { AccountExistenceState } from "@domain/entity-account-existence";
import type { AccountGateState } from "@domain/entity-account-gate";
import type { AccountBalancesState } from "@domain/entity-account-balance";
import type { AccountOperationsState } from "@domain/entity-account-operation";
import type { AccountBalanceHistoriesState } from "@domain/entity-account-balance-history";
import type {
  AccountsState as AccountEntriesState,
  DiscoveredAccountsState,
} from "@domain/entity-account";
import type { AppLockState } from "@features/platform-app-lock";
import type { ReceiveOptionsDrawerState } from "./receiveOptionsDrawer";
import type { TransferDrawerState } from "./transferDrawer";
import type { DeviceOsUpdateState } from "@domain/entity-device-os-update";
import type { SwapTransactionStatusDrawerState } from "./swapTransactionStatusDrawer";
import type { CurrencyRegionRestrictedDrawerState } from "./currencyRegionRestrictedDrawer";
import type { PostOnboardingHubDrawerState } from "./postOnboardingHubDrawer";
import type { SendFlowState } from "./sendFlow";
import type { PayCardBalanceState } from "@features/flow-pay-balance/state";
import type { PayCardFeatureTourState } from "@features/flow-pay-feature-tour/state";
import type { ReceiveVerifyHintState } from "@features/flow-receive/state";
import type { PayCardAuthState, PayCardLoginIntroState } from "@features/flow-pay-card-auth/state";
import type { PayCardOnboardingWidgetState } from "@features/flow-pay-card-widget/state";
import type { AccountAnalyticsIntroductionState } from "@features/flow-account-detail-analytics-notice/state";
import type { MockServerOverlayState } from "@features/flow-device-mock-server/state";
import type { IdentitiesState } from "@domain/entity-client-identity";
import type { NotificationPermissionStatus } from "~/logic/getNotificationPermissionStatus";
import { RebornBuyDeviceDrawerState } from "./rebornBuyDeviceDrawer";
import type { PortfolioRefreshState } from "./portfolioRefresh";
import type { PortfolioBalanceDisplayState } from "./portfolioBalanceDisplay";
import type { HistoryState } from "./history";
import type { RecoverStateSliceState } from "./recoverState";
import type { LiveAppModalState } from "./liveAppModal";
import type { KnownDevicesState } from "./knownDevices";
import type { GenericAwarenessModalState } from "./genericAwarenessModal";
import type { BackupHubFeatureIntroState } from "./backupHubFeatureIntro";
import type { ProductTourDrawerState } from "./productTourDrawer";

// === ACCOUNT STATE ===

export type AccountsState = {
  active: Account[];
};

// === APP STATE ===

export type FwUpdateBackgroundEvent =
  | {
      type: "confirmPin";
    }
  | {
      type: "downloadingUpdate";
      progress?: number;
    }
  | {
      type: "confirmUpdate";
    }
  | {
      type: "flashingMcu";
      progress?: number;
      installing?: string | null;
    }
  | {
      type: "firmwareUpdated";
      updatedDeviceInfo?: DeviceInfo;
    }
  | {
      type: "error";
      error: Error;
    }
  | {
      type: "log";
      message: string;
    };

export type AppState = {
  debugMenuVisible: boolean;
  isConnected: boolean | null;
  hasConnectedDevice: boolean;
  modalLock: boolean;
  backgroundEvents: Array<FwUpdateBackgroundEvent>;
  isMainNavigatorVisible: boolean;
  /** For deep links that inadvertently trigger privacy lock. Reset to false on close. */
  isPasswordLockBlocked: boolean;
  /** Reboot ID for triggering app remount */
  rebootId: number;
  /** Incremented when `ledgerlive://product-tour` is handled so the Product Tour subtree can open after navigation to Portfolio. */
  productTourDeeplinkNonce: number;
};

// === AUTH STATE ===

export type AuthState = {
  isLocked: boolean;
  biometricsError: Error | null;
  authModalOpen: boolean;
};

// === BLE STATE ===

export type DeviceLike = {
  id: string;
  name: string;
  deviceInfo?: DeviceInfo;
  appsInstalled?: number;
  modelId: DeviceModelId;
};

export type BleState = {
  knownDevices: DeviceLike[];
};

// === NOTIFICATIONS STATE ===

export type NotificationsState = {
  /** The authorization status of the system notifications */
  permissionStatus?: NotificationPermissionStatus;
  /** Boolean indicating whether the push notifications modal is opened or closed */
  isPushNotificationsModalOpen: boolean;
  /** This helps us know what action caused the push notifications modal to open */
  drawerSource?:
    | "onboarding"
    | "send"
    | "dapp_complete"
    | "receive"
    | "swap"
    | "stake"
    | "add_favorite_coin"
    | "inactivity";
  drawerPromptTarget?: NotificationPromptTarget;
  /** Data related to the user's app usage. We use this data to prompt the push notifications modal on certain conditions only */
  dataOfUser?: DataOfUser;
};

// === DYNAMIC CONTENT STATE ===

export type DynamicContentState = {
  /** Dynamic content cards displayed in the Wallet Page */
  walletCards: WalletContentCard[];
  /** Dynamic content cards displayed in an Asset Page */
  assetsCards: AssetContentCard[];
  /** Dynamic content cards displayed in Notification Center */
  notificationCards: NotificationContentCard[];
  /** Dynamic content cards handling flexible categories throughout the app */
  categoriesCards: CategoryContentCard[];
  /** Dynamic content cards displayed in the landing page as sticky CTA */
  landingPageStickyCtaCards: LandingPageStickyCtaContentCard[];
  /** Dynamic content cards for Ledger Wallet Mobile */
  mobileCards: BrazeContentCard[];
  /** Check if CC are loading */
  isLoading: boolean;
  /** Local/debug category cards (merged in selectors, not from Braze) */
  localCategoriesCards: CategoryContentCard[];
  /** Local/debug mobile cards (merged in selectors, not from Braze) */
  localMobileCards: BrazeContentCard[];
  /** Local/debug wallet carousel cards (bottom Portfolio carousel, merged in selector) */
  localWalletCards: WalletContentCard[];
};

// === IN VIEW STATE ===

export type InViewState = {
  hasItems: boolean;
};

// === RATINGS STATE ===

export type RatingsState = {
  /** Boolean indicating whether the ratings flow modal is opened or closed */
  isRatingsModalOpen: boolean;

  /** The route name of the current screen displayed in the app, it is updated every time the displayed screen change */
  currentRouteName?: string | null;

  /** The happy moment that triggered the oppening of the ratings modal */
  happyMoment?: RatingsHappyMoment;

  /** Data related to the user's app usage. We use this data to prompt the rating flow on certain conditions only */
  dataOfUser?: RatingsDataOfUser;
};

// === SETTINGS STATE ===

export enum OnboardingType {
  restore = "restore",
  connect = "connect",
  setupNew = "setup new",
  walletSync = "wallet sync",
}

export type CurrencySettings = {
  confirmationsNb: number;
  unit: Unit;
};

export type Privacy = {
  // Is a password setted by the user ?
  hasPassword: boolean;
  // when we set the privacy, we also retrieve the biometricsType info
  biometricsType?: string | null;
  // this tells if the biometrics was enabled by user yet
  biometricsEnabled: boolean;
};

export type Pair = {
  from: Currency;
  to: Currency;
  exchange?: string | null;
};

export type supportedCountervaluesData = {
  value: string;
  ticker: string;
  label: string;
  currency: Currency;
};

/** Debug-only override for the OS update banner. */
export type DebugOsUpdateBannerMode = "off" | "card" | "compact";

export type MockServerSettings = {
  enabled: boolean;
  url: string;
  token: string;
};

export type SettingsState = {
  privacy: Privacy | null | undefined;
  pairExchanges: Record<string, string | null | undefined>;
  selectedTimeRange: PortfolioRange;
  orderAccounts: string;
  hasCompletedCustomImageFlow: boolean;
  hasCompletedOnboarding: boolean;
  onboardingCompletionDate: string | null;
  isOnboardingFlow: boolean;
  isOnboardingFlowReceiveSuccess: boolean;
  isPostOnboardingFlow: boolean;
  hasInstalledAnyApp: boolean;
  readOnlyModeEnabled: boolean;
  hasOrderedNano: boolean;
  graphCountervalueFirst: boolean;
  /** Developer toggle: the app acts as if it ran on an Apollo device, until Device XP tells. */
  simulateApolloDevice: boolean;
  hideExperimentalHeader: boolean;
  dismissedBanners: string[];
  dismissedDynamicCards: string[];
  // number is the legacy type from LLM V2
  seenDevices: DeviceModelInfo[];
  knownDeviceModelIds: Record<DeviceModelId, boolean>;
  lastConnectedDevice: Device | null;
  sensitiveAnalytics: boolean;
  onboardingHasDevice: boolean | null;
  isReborn: boolean | null;
  onboardingType: OnboardingType | null;
  customLockScreenType: ImageType | null;

  lastSeenCustomImage: {
    size: number;
    hash: string;
  };
  /** True if user never clicked on the AllowNotifications button in the notifications settings */
  debugAppLevelDrawerOpened: boolean;
  dateFormat: string;
  /* NB: Protect is the former codename for Ledger Recover */
  hasBeenUpsoldProtect: boolean;
  hasBeenRedirectedToPostOnboarding: boolean;
  generalTermsVersionAccepted?: string;
  depositFlow: {
    hasClosedWithdrawBanner: boolean;
  };
  hasSeenAnalyticsOptInPrompt: boolean;
  debugOsUpdateBannerMode: DebugOsUpdateBannerMode;
  developerToolsUnlocked: boolean;
  mockServer: MockServerSettings;
  dismissedContentCards: { [id: string]: number };
  starredMarketCoins: string[];
  fromLedgerSyncOnboarding: boolean;
  hasDismissedContactsFeatureIntroduction: boolean;
  productTourCompleted: boolean;
  hasSeenQ2WalletV4Tour: boolean;
  hasSeenQ3WalletV4Tour: boolean;
  deprecationDoNotRemind: string[];
  hasClickedRecover: boolean;
};

export type NotificationsSettings = SettingsNotificationsState;

// === WALLET CONNECT STATE ===

export type WalletConnectState = {
  uri?: string;
};

// === EARN STATE ===

export type OptionMetadata = { button: string; live_app: string; flow: string; link?: string };

export type EarnState = {
  infoModal: {
    message?: string;
    messageTitle?: string;
    learnMoreLink?: string;
  };
  infoBottomSheet?: {
    message: string;
    title: string;
    linkText?: string;
    linkHref?: string;
  };
  menuModal?: {
    title?: string;
    options: { label: string; metadata: OptionMetadata }[];
  };
  menuBottomSheet?: { icon: string; label: string; metadata: OptionMetadata }[];
  protocolInfoModal?: true;
  actionDialog?: ActionDialogParams;
};

// === PROTECT STATE ===

export type ProtectData = {
  services: {
    Protect: {
      available: boolean;
      active: boolean;
      paymentDue: boolean;
      subscribedAt: number;
      lastPaymentDate: number;
    };
  };
  accessToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  refreshToken: string;
  tokenType: string;
};

export type ProtectState = {
  data: ProtectData;
  protectStatus: ProtectStateNumberEnum;
};

// === MARKET STATE ===

export type MarketState = {
  marketParams: MarketListRequestParams;
  marketFilterByStarredCurrencies: boolean;
  marketCurrentPage: number;
  hideTransactionsOnChart: boolean;
};

// === ASSET LIST CONFIG STATE (V4) ===

export type MarketListSorting = "marketCap" | "volume" | "gainers" | "losers";
export type MarketListFilterTimeframe = "1D" | "7D" | "30D" | "1Y";
export type { MarketListCategory };

export type MarketListConfigState = {
  sorting: MarketListSorting;
  timeframe: MarketListFilterTimeframe;
  /** Selected network id, or `undefined` for all networks (consumed by LIVE-29972). */
  network: string | undefined;
};

// === MARKET BANNER STATE (V4) ===

export type MarketBannerRanking = "trending" | "gainers" | "losers" | "favorites";

export type MarketBannerState = {
  ranking: MarketBannerRanking;
};

// === WALLETSYNC STATE ===

export type WalletSyncState = {
  isManageKeyDrawerOpen: boolean;
  isActivateDrawerOpen: boolean;
  activateDrawerStep: Steps;
  returnsToEntryScreen: boolean;
};

// === LARGEMOVER STATE ===

export type LargeMoverState = {
  tutorial: boolean;
};

// === DEEPLINK INSTALL APP STATE ===

export type DeeplinkInstallAppState = {
  isDrawerOpen: boolean;
  appToInstall: string | null;
  selectedDevice: Device | null;
};

// === ROOT STATE ===

export type State = LLMRTKApiState & {
  accounts: AccountsState;
  appConfig: AppConfigState;
  appstate: AppState;
  auth: AuthState;
  ble: BleState;
  borrow: BorrowState;
  countervalues: CountervaluesStoreState;
  countervaluesExtraSessionTracking: TrackingPair[];
  deeplinkInstallApp: DeeplinkInstallAppState;
  dynamicContent: DynamicContentState;
  earn: EarnState;
  featureFlags: FeatureFlagsState;
  genericAwarenessModal: GenericAwarenessModalState;
  backupHubFeatureIntro: BackupHubFeatureIntroState;
  productTourDrawer: ProductTourDrawerState;
  history: HistoryState;
  identities: IdentitiesState;
  inView: InViewState;
  knownDevices: KnownDevicesState;
  largeScreenUpsellModal: LargeScreenUpsellModalState;
  largeMover: LargeMoverState;
  liveConfigOverrides: LiveConfigOverridesState;
  market: MarketState;
  marketListConfig: MarketListConfigState;
  marketBanner: MarketBannerState;
  modularDrawer: ModularDrawerState;
  receiveOptionsDrawer: ReceiveOptionsDrawerState;
  rebornBuyDeviceDrawer: RebornBuyDeviceDrawerState;
  transferDrawer: TransferDrawerState;
  deviceOsUpdate: DeviceOsUpdateState;
  swapTransactionStatusDrawer: SwapTransactionStatusDrawerState;
  currencyRegionRestrictedDrawer: CurrencyRegionRestrictedDrawerState;
  notifications: NotificationsState;
  postOnboarding: PostOnboardingState;
  postOnboardingHubDrawer: PostOnboardingHubDrawerState;
  predictions: PredictionsState;
  protect: ProtectState;
  ratings: RatingsState;
  sendFlow: SendFlowState;
  payCardBalance: PayCardBalanceState;
  payCardFeatureTour: PayCardFeatureTourState;
  receiveVerifyHint: ReceiveVerifyHintState;
  payCardOnboardingWidget: PayCardOnboardingWidgetState;
  mockServerOverlay: MockServerOverlayState;
  payCardAuth: PayCardAuthState;
  payCardLoginIntro: PayCardLoginIntroState;
  accountAnalyticsIntroduction: AccountAnalyticsIntroductionState;
  settings: SettingsState;
  settingsPrivacy: SettingsPrivacyState;
  settingsSecurity: SettingsSecurityState;
  settingsCurrency: SettingsCurrencyState;
  settingsLanguage: SettingsLanguageState;
  settingsTheme: SettingsThemeState;
  settingsAssetManagement: SettingsAssetManagementState;
  settingsNotifications: SettingsNotificationsState;
  toasts: ToastState;
  trustchain: KeyRingState;
  [AGENT_INTENT_IDENTITY_KEY]: AgentIntentIdentityState;
  wallet: WalletState;
  walletconnect: WalletConnectState;
  walletSync: WalletSyncState;
  portfolioRefresh: PortfolioRefreshState;
  portfolioBalanceDisplay: PortfolioBalanceDisplayState;
  recoverState: RecoverStateSliceState;
  liveAppModal: LiveAppModalState;
  supportedFiats: SupportedFiatsState;
  contacts: ContactsState;
  avatar: StoredAvatar;
  accountData: AccountDataState;
  accountReceives: AccountReceivesState;
  accountReceiveNotices: AccountReceiveNoticesState;
  accountStaking: AccountStakingState;
  accountExistence: AccountExistenceState;
  accountGate: AccountGateState;
  accountBalances: AccountBalancesState;
  accountOperations: AccountOperationsState;
  accountBalanceHistories: AccountBalanceHistoriesState;
  accountEntries: AccountEntriesState;
  discoveredAccounts: DiscoveredAccountsState;
  appLock: AppLockState;
};
