import * as coinIntegration from "./metadata/coin-integration";
import * as engagement from "./metadata/engagement";
import * as platform from "./metadata/platform";
import * as trading from "./metadata/trading";
import * as walletXp from "./metadata/wallet-xp";

export const tools = {
  "feature-flags": platform.featureFlags,
  env: platform.env,
  "pay-card": walletXp.payCard,
  trustchain: platform.trustchain,
  "cloud-sync": platform.cloudSync,
  "device-onboarding": engagement.deviceOnboarding,
  account: platform.account,
  "account-balance": walletXp.accountBalance,
  "account-staking": walletXp.accountStaking,
  "account-operation": walletXp.accountOperation,
  "account-balance-history": walletXp.accountBalanceHistory,
  "account-portfolio": platform.accountPortfolio,
  "account-descriptor": platform.accountDescriptor,
  "account-discovery": platform.accountDiscovery,
  "account-data": platform.accountData,
  "account-source-portfolio": platform.accountSourcePortfolio,
  "app-config": platform.appConfig,
  "account-name": platform.accountName,
  "account-receive": platform.accountReceive,
  "account-existence": platform.accountExistence,
  "account-gate": platform.accountGate,
  "mock-accounts": platform.mockAccounts,
  "account-detail": walletXp.accountDetail,
  "coin-config": coinIntegration.coinConfig,
  receive: walletXp.receive,
  predictions: trading.predictions,
  "intent-wallet-sync": walletXp.intentWalletSync,
  "app-toggles": walletXp.appToggles,
  "modular-drawer": walletXp.modularDrawer,
  "crypto-assets-list": walletXp.cryptoAssetsList,
  "wallet-features": walletXp.walletFeatures,
  contacts: walletXp.contacts,
  toasts: walletXp.toasts,
  logs: platform.logs,
} as const;

/**
 * Host-supplied configuration passed to the DevTools shell.
 *
 * One entry per tool the host wants to enable, in the order they should appear.
 */
export type DevToolsConfig = Array<DevToolConfig>;

/**
 * Union of every registered tool's `{ id, config }` pair.
 *
 * Each member ties a tool id to the exact props that tool expects, so the
 * host gets type-checked configuration per tool.
 *
 * For propless tools, `config` must be `undefined` — e.g. `{ id: "dummy", config: undefined }`.
 */
export type DevToolConfig =
  | { id: "feature-flags"; config: platform.FeatureFlagsToolProps }
  | { id: "env"; config: platform.EnvDevToolProps }
  | { id: "pay-card"; config: walletXp.PayCardToolProps }
  | { id: "trustchain"; config: platform.TrustchainDevToolProps }
  | { id: "cloud-sync"; config: platform.CloudSyncDevToolProps }
  | { id: "device-onboarding"; config: engagement.DeviceOnboardingToolProps }
  | { id: "account"; config: platform.AccountToolProps }
  | { id: "account-balance"; config: walletXp.AccountBalanceToolProps }
  | { id: "account-staking"; config: walletXp.AccountStakingToolProps }
  | { id: "account-operation"; config: walletXp.AccountOperationToolProps }
  | { id: "account-balance-history"; config: walletXp.AccountBalanceHistoryToolProps }
  | { id: "account-portfolio"; config: platform.AccountPortfolioToolProps }
  | { id: "account-descriptor"; config: platform.AccountDescriptorToolProps }
  | { id: "account-data"; config: platform.AccountDataToolProps }
  | { id: "account-source-portfolio"; config: platform.PortfolioSourceToolProps }
  | { id: "app-config"; config: platform.AppConfigToolProps }
  | { id: "account-name"; config: platform.AccountNameToolProps }
  | { id: "account-receive"; config: platform.AccountReceiveToolProps }
  | { id: "account-existence"; config: platform.AccountExistenceToolProps }
  | { id: "account-gate"; config: platform.AccountGateToolProps }
  | { id: "mock-accounts"; config: platform.MockAccountsToolProps }
  | { id: "account-detail"; config: walletXp.AccountDetailToolProps }
  | { id: "coin-config"; config: coinIntegration.CoinConfigToolProps }
  | { id: "receive"; config: walletXp.ReceiveToolProps }
  | { id: "predictions"; config: trading.PredictionsToolProps }
  | { id: "intent-wallet-sync"; config: walletXp.IntentWalletSyncToolProps }
  | { id: "app-toggles"; config: walletXp.AppTogglesToolProps }
  | { id: "modular-drawer"; config: walletXp.ModularDrawerToolProps }
  | { id: "crypto-assets-list"; config: walletXp.CryptoAssetsListToolProps }
  | { id: "wallet-features"; config: walletXp.WalletFeaturesToolProps }
  | { id: "account-discovery"; config: platform.AccountDiscoveryToolProps }
  | { id: "contacts"; config: walletXp.ContactsToolProps }
  | { id: "toasts"; config: walletXp.ToastsToolProps }
  | { id: "logs"; config: platform.LogsToolProps };
