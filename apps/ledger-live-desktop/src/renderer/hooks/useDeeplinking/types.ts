import { Account, TokenAccount, NonAccountString, WalletApiAccountId } from "@ledgerhq/types-live";
import { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { AppDispatch } from "~/state-manager/configureStore";

export type NavigateFn = (
  pathname: string,
  state?: {
    [k: string]: string | number | boolean | object | null | undefined;
  },
  search?: string,
  options?: { replace?: boolean },
) => void;

export type OpenAddAccountFlowFn = (
  currency: CryptoOrTokenCurrency,
  onAccountCreated?: (account: Account | TokenAccount, parentAccount?: Account) => void,
) => void;

export type OpenAssetFlowFn = () => void;

export type OpenSendFlowFn = (params?: {
  account?: Account | TokenAccount;
  parentAccount?: Account;
  recipient?: string;
  amount?: string;
}) => void;

export type PostOnboardingDeeplinkHandlerFn = (device?: string) => void;

export type TryRedirectToPostOnboardingOrRecoverFn = () => boolean;

export interface DeeplinkHandlerContext {
  dispatch: AppDispatch;
  accounts: Account[];
  hasCompletedOnboarding: boolean;
  navigate: NavigateFn;
  openAddAccountFlow: OpenAddAccountFlowFn;
  openAssetFlow: OpenAssetFlowFn;
  openSendFlow: OpenSendFlowFn;
  postOnboardingDeeplinkHandler: PostOnboardingDeeplinkHandlerFn;
  tryRedirectToPostOnboardingOrRecover: TryRedirectToPostOnboardingOrRecoverFn;
  currentPathname: string;
  /** Current URL search (e.g. `?foo=bar`), used to detect repeated Recover deeplinks. */
  currentSearch: string;
  /** Current React Router location state (used to preserve fields when forcing Recover navigation). */
  currentLocationState: unknown;
  /** Path to the accounts list screen (`/cryptos`). */
  accountsPath: string;
  /** Default Ledger Recover app id (from feature flag) for recover deeplink when no path is given */
  recoverAppId?: string;
  /** `lwdProductTour` — Product Tour dialog is only mounted on Portfolio when enabled; avoid opening dialog Redux state when false. */
  isProductTourEnabled: boolean;
  /** `lwdGenericAwarenessModal` — deeplink opens the modal only when this flag is enabled. */
  isGenericAwarenessModalEnabled: boolean;
  /** `lwdPayTab` — deeplink navigates to `/paytab` only when this flag is enabled; otherwise falls back to the default handler. */
  isPayTabEnabled: boolean;
  /** `lwdContacts` — deeplink navigates to `/contacts` only when this flag is enabled; otherwise falls back to the default handler. */
  isContactsEnabled: boolean;
  /** `ptxPredictionsLiveAppDesktop` enabled and its manifest found, or the live app catalog still loading so a cold-start deeplink is not dropped. */
  isPredictionsAvailable: boolean;
  hasLedgerSyncTrustchain: boolean;
  isLedgerSyncFaked: boolean;
}

export interface ParsedDeeplink {
  url: string;
  path: string;
  query: Record<string, string>;
  search: string;
  tracking: DeeplinkTrackingData;
}

export interface DeeplinkTrackingData {
  ajsPropSource?: string;
  ajsPropCampaign?: string;
  ajsPropTrackData?: string;
  currency?: string;
  installApp?: string;
  appName?: string;
  deeplinkSource?: string;
  deeplinkType?: string;
  deeplinkDestination?: string;
  deeplinkChannel?: string;
  deeplinkMedium?: string;
  deeplinkCampaign?: string;
  deeplinkLocation?: string;
  url?: string;
}

export interface AccountsRoute {
  type: "accounts";
  address?: string;
}

export interface AccountRoute {
  type: "account";
  currency?: string;
  address?: string;
}

export interface AddAccountRoute {
  type: "add-account";
  currency?: string;
}

export interface BuyRoute {
  type: "buy";
  search: string;
}

export interface EarnRoute {
  type: "earn";
  path: string;
  cryptoAssetId?: string;
  accountId?: NonAccountString;
  search: string;
}

export interface BorrowRoute {
  type: "borrow";
  path: string;
  query: Record<string, string>;
  search: string;
}

export interface ManagerRoute {
  type: "myledger";
  installApp?: string;
}

export interface SwapRoute {
  type: "swap";
  amountFrom?: string;
  fromAccountId?: WalletApiAccountId;
  fromToken: string;
  toToken: string;
  affiliate?: string;
  fromPath?: string;
  toCurrency?: string;
  fromCurrency?: string;
  toAccountId?: WalletApiAccountId;
  history?: boolean;
  swapId?: string;
}

export interface BridgeRoute {
  type: "bridge";
  origin?: string;
  appName?: string;
}

export interface SendRoute {
  type: "send";
  currency?: string;
  recipient?: string;
  amount?: string;
}

export interface ReceiveRoute {
  type: "receive";
  currency?: string;
  recipient?: string;
  amount?: string;
}

export interface DelegateRoute {
  type: "delegate";
  currency?: string;
  recipient?: string;
  amount?: string;
}

export interface SettingsRoute {
  type: "settings";
  path: string;
}

export interface CardRoute {
  type: "card";
  query: Record<string, string>;
}

export interface DiscoverRoute {
  type: "discover";
  path: string;
  query: Record<string, string>;
  search: string;
}

export interface WalletConnectRoute {
  type: "wc";
  uri?: string;
  query: Record<string, string>;
}

export interface MarketRoute {
  type: "market";
  path: string;
  /** Optional pre-selected category (e.g. `?category=stocks`); unknown values fall back to `all`. */
  category?: string;
}

export interface AssetRoute {
  type: "asset";
  path: string;
}

export interface RecoverRoute {
  type: "recover";
  path: string;
  search: string;
}

export interface RecoverRestoreFlowRoute {
  type: "recover-restore-flow";
}

export interface PostOnboardingRoute {
  type: "post-onboarding";
  device?: string;
}

export interface PerpsRoute {
  type: "perps";
}

export interface PredictionsRoute {
  type: "predictions";
  query: Record<string, string>;
}

export interface PayTabRoute {
  type: "paytab";
  /**
   * The OAuth authorization code, when the Card login redirect brought one. The provider redirects to
   * `go.ledger.com`, which sends the browser on to `ledgerlive://paytab?code=…`.
   */
  code?: string;
  /**
   * The login attempt this code answers, echoed back by the provider. Lets the flow tell a stray
   * redirect from an abandoned attempt apart from the one it is currently waiting on.
   */
  state?: string;
  /**
   * The provider app the holder belongs to. The provider runs one app per region, and the Card API
   * routes on it.
   */
  appId?: string;
}

export interface ContactsRoute {
  type: "contacts";
}

export interface LedgerSyncRoute {
  type: "ledgersync";
}

export interface ProductTourRoute {
  type: "product-tour";
}

export interface GenericAwarenessModalRoute {
  type: "generic-awareness-modal";
  id?: string;
}

export interface DefaultRoute {
  type: "default";
}

export type DeeplinkRoute =
  | AccountsRoute
  | AccountRoute
  | AddAccountRoute
  | BuyRoute
  | EarnRoute
  | BorrowRoute
  | ManagerRoute
  | SwapRoute
  | BridgeRoute
  | SendRoute
  | ReceiveRoute
  | DelegateRoute
  | SettingsRoute
  | CardRoute
  | DiscoverRoute
  | WalletConnectRoute
  | MarketRoute
  | AssetRoute
  | RecoverRoute
  | RecoverRestoreFlowRoute
  | PerpsRoute
  | PredictionsRoute
  | PayTabRoute
  | ContactsRoute
  | PostOnboardingRoute
  | LedgerSyncRoute
  | ProductTourRoute
  | GenericAwarenessModalRoute
  | DefaultRoute;

export type RouteByType<T extends DeeplinkRoute["type"]> = Extract<DeeplinkRoute, { type: T }>;

export type DeeplinkHandler<T extends DeeplinkRoute["type"]> = (
  route: RouteByType<T>,
  context: DeeplinkHandlerContext,
) => void | Promise<void>;

export type DeeplinkHandlerRegistry = {
  [K in DeeplinkRoute["type"]]?: DeeplinkHandler<K>;
};
