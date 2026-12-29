import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type {
  Account,
  AccountLike,
  DeviceInfo,
  FirmwareUpdateContext,
  Operation,
  AccountId,
  AnyAccountId,
  NonAccountString,
  WalletApiAccountId,
  OperationId,
} from "@ledgerhq/types-live";
import type { NavigatorScreenParams } from "@react-navigation/native";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { Device as DmkDevice } from "@ledgerhq/live-dmk-shared";
import type {
  PerpsDepositUiParams,
  PerpsSignResult,
  PerpsWithdrawUiParams,
} from "@ledgerhq/live-common/wallet-api/Perps/server";
import type { SendFlowInitParams } from "@ledgerhq/live-common/flows/send/types";
import type { DecodedURISchemePayment } from "@ledgerhq/live-common/flows/send/utils/uriScheme";
import type { PerpsTransactionSignedParams } from "@ledgerhq/live-common/wallet-api/Perps/reviewDetails";
import type { AssetDetailNavigatorParamsList } from "LLM/features/AssetDetail/types";
import type { AssetsNavigatorParamsList } from "LLM/features/Assets/types";
import type { DeviceSelectionNavigatorParamsList } from "LLM/features/DeviceSelection/types";
import type { MarketListRouteParams } from "LLM/features/Market/types";
import type { AnalyticsNavigatorParamsList } from "LLM/features/Analytics/types";
import type { OperationsHistoryNavigatorParamsList } from "LLM/features/OperationsHistory/types";
import type { Web3HubStackParamList, Web3HubTabStackParamList } from "LLM/features/Web3Hub/types";
import type { AgentIntentNavigatorParamList } from "LLM/features/AgentIntent";
import type { DiscoverNavigatorStackParamList } from "./DiscoverNavigator";
import type { MyLedgerNavigatorStackParamList } from "./MyLedgerNavigator";
import { NavigatorName, ScreenName } from "~/const";
import type { FirmwareUpdateProps } from "~/screens/FirmwareUpdate";
import type { AlgorandOptInFlowParamList } from "../../../families/algorand/OptInFlow/types";
import type { CeloActivateFlowParamList } from "../../../families/celo/ActivateFlow/types";
import type { CeloLockFlowParamList } from "../../../families/celo/LockFlow/types";
import type { CeloRegistrationFlowParamList } from "../../../families/celo/RegistrationFlow/types";
import type { CeloRevokeFlowFlowParamList } from "../../../families/celo/RevokeFlow/types";
import type { CeloUnlockFlowParamList } from "../../../families/celo/UnlockFlow/types";
import type { CeloVoteFlowParamList } from "../../../families/celo/VoteFlow/types";
import type { CeloWithdrawFlowParamList } from "../../../families/celo/WithdrawFlow/types";
import type { CosmosClaimRewardsFlowParamList } from "../../../families/cosmos/ClaimRewardsFlow/types";
import type { CosmosDelegationFlowParamList } from "../../../families/cosmos/DelegationFlow/types";
import type { CosmosRedelegationFlowParamList } from "../../../families/cosmos/RedelegationFlow/types";
import type { CosmosUndelegationFlowParamList } from "../../../families/cosmos/UndelegationFlow/types";
import type { EditTransactionParamList } from "../../../families/evm/EditTransactionFlow/EditTransactionParamList";
import type { EvmDelegationFlowParamList } from "../../../families/evm/DelegationFlow/types";
import type { EvmUndelegationFlowParamList } from "../../../families/evm/UndelegationFlow/types";
import type { EvmClaimRewardsFlowParamList } from "../../../families/evm/ClaimRewardsFlow/types";
import type { EvmWithdrawFlowParamList } from "../../../families/evm/WithdrawFlow/types";
import type { BitcoinEditTransactionParamList } from "../../../families/bitcoin/EditTransactionFlow/EditTransactionParamList";
import type { AleoBondPublicFlowParamList } from "../../../families/aleo/BondPublicFlow/types";
import type { AleoClaimUnbondFlowParamList } from "../../../families/aleo/ClaimUnbondFlow/types";
import type { AleoUnbondFlowParamList } from "../../../families/aleo/UnbondFlow/types";
import type { PolkadotBondFlowParamList } from "../../../families/polkadot/BondFlow/types";
import type { PolkadotNominateFlowParamList } from "../../../families/polkadot/NominateFlow/types";
import type { PolkadotRebondFlowParamList } from "../../../families/polkadot/RebondFlow/type";
import type { PolkadotSimpleOperationFlowParamList } from "../../../families/polkadot/SimpleOperationFlow/types";
import type { PolkadotUnbondFlowParamList } from "../../../families/polkadot/UnbondFlow/type";
import type { SolanaDelegationFlowParamList } from "../../../families/solana/DelegationFlow/types";
import type { StellarAddAssetFlowParamList } from "../../../families/stellar/AddAssetFlow/types";
import type { StacksStakingFlowParamList } from "../../../families/stacks/StakingFlow/types";
import type { StacksUnstakingFlowParamList } from "../../../families/stacks/UnstakingFlow/types";
import type { TezosDelegationFlowParamList } from "../../../families/tezos/DelegationFlow/types";
import type { TezosStakeFlowParamList } from "../../../families/tezos/StakeFlow/types";
import type { TezosUnstakeFlowParamList } from "../../../families/tezos/UnstakeFlow/types";
import type { InternetComputerStakingFlowParamList } from "../../../families/internet_computer/StakingFlow/types";
import type { InternetComputerNeuronManageFlowParamList } from "../../../families/internet_computer/NeuronManageFlow/types";
import type { TronVoteFlowParamList } from "../../../families/tron/VoteFlow/types";
import type { HederaAssociateTokenFlowParamList } from "../../../families/hedera/AssociateTokenFlow/types";
import type { XrpAddTokenFlowParamList } from "../../../families/xrp/AddTokenFlow/types";
import type { XrpManageTokenFlowParamList } from "../../../families/xrp/ManageTokenFlow/types";
import type { CantonOnboardAccountParamList } from "../../../families/canton/Onboard/types";
import type { ConcordiumOnboardAccountParamList } from "../../../families/concordium/Onboard/types";
import type { HederaDelegationFlowParamList } from "../../../families/hedera/DelegationFlow/types";
import type { HederaUndelegationFlowParamList } from "../../../families/hedera/UndelegationFlow/types";
import type { HederaRedelegationFlowParamList } from "../../../families/hedera/RedelegationFlow/types";
import type { HederaClaimRewardsFlowParamList } from "../../../families/hedera/ClaimRewardsFlow/types";
import type { AccountSettingsNavigatorParamList } from "./AccountSettingsNavigator";
import type { AccountsNavigatorParamList } from "./AccountsNavigator";
import type { AddAccountsNavigatorParamList } from "./AddAccountsNavigator";
import type { AnalyticsOptInPromptNavigatorParamList } from "./AnalyticsOptInPromptNavigator";
import type { BuyDeviceNavigatorParamList } from "./BuyDeviceNavigator";
import type { ClaimRewardsNavigatorParamList } from "./ClaimRewardsNavigator";
import type { CustomErrorNavigatorParamList } from "./CustomErrorNavigator";
import type { CustomImageNavigatorParamList } from "./CustomImageNavigator";
import type { BorrowLiveAppNavigatorParamList } from "./BorrowLiveAppNavigator";
import type { PredictionsLiveAppNavigatorParamList } from "./PredictionsLiveAppNavigator";
import type { EarnLiveAppNavigatorParamList } from "./EarnLiveAppNavigator";
import type { ExchangeStackNavigatorParamList } from "./ExchangeStackNavigator";
import type { FeesNavigatorParamsList } from "./FeesNavigator";
import type { FreezeNavigatorParamList } from "./FreezeNavigator";
import type { LandingPagesNavigatorParamList } from "./LandingPagesNavigator";
import type { MainNavigatorParamList } from "./MainNavigator";
import type { NoFundsNavigatorParamList } from "./NoFundsNavigator";
import type { NotificationCenterNavigatorParamList } from "./NotificationCenterNavigator";
import type { PasswordAddFlowParamList } from "./PasswordAddFlowNavigator";
import type { PasswordModifyFlowParamList } from "./PasswordModifyFlowNavigator";
import type { PlatformExchangeNavigatorParamList } from "./PlatformExchangeNavigator";
import type { PostOnboardingNavigatorParamList } from "./PostOnboardingNavigator";
import type { PtxNavigatorParamList } from "./PtxNavigator";
import type { ReceiveFundsStackParamList } from "./ReceiveFundsNavigator";
import type { RequestAccountNavigatorParamList } from "./RequestAccountNavigator";
import type { SendFundsNavigatorStackParamList } from "./SendFundsNavigator";
import type { SettingsNavigatorStackParamList } from "./SettingsNavigator";
import type { SignMessageNavigatorStackParamList } from "./SignMessageNavigator";
import type { SignTransactionNavigatorParamList } from "./SignTransactionNavigator";
import type { StakeNavigatorParamList } from "./StakeNavigator";
import type { SwapNavigatorParamList } from "./SwapNavigator";
import type { SwapSubScreensNavigatorParamList } from "./SwapSubScreensNavigator";
import type { PerpsNavigatorParamList } from "./PerpsNavigator";
import type { ReceiveNavigatorParamList } from "./ReceiveNavigator";
import type { GlobalSearchNavigatorParamList } from "LLM/features/GlobalSearch/types";
import type { UnfreezeNavigatorParamList } from "./UnfreezeNavigator";
import type { WalletConnectLiveAppNavigatorParamList } from "./WalletConnectLiveAppNavigator";
import type { WalletSyncNavigatorStackParamList } from "./WalletSyncNavigator";
import { SignRawTransactionNavigatorParamList } from "./SignRawTransactionNavigator";
import type { MyWalletNavigatorStackParamList } from "LLM/features/MyWallet/types";
import type { BackupHubNavigatorParamList } from "LLM/features/BackupHub/types";
import type { OsUpdateFlowMode } from "@features/flow-device-os-update";

export type CommonAddAccountNavigatorParamsList = {
  currency?: CryptoCurrency | TokenCurrency | null;
  token?: TokenCurrency;
  returnToSwap?: boolean;
  analyticsPropertyFlow?: string;
  onSuccess?: (account: AccountLike, parentAccount?: Account) => void;
  onError?: (_: Error) => void;
};

export type RecoverRouteParams = {
  platform?: string;
  device?: Device;
  fromOnboarding?: boolean;
  name?: string;
  source?: string;
  redirectTo?: string;
  callback?: string;
  date?: string;
};

type ZcashActivationParams = { accountId: AccountId };

export type ZcashActivationFlowParamList = {
  [ScreenName.ZcashActivationBirthday]: ZcashActivationParams;
  [ScreenName.ZcashActivationUfvk]: ZcashActivationParams;
  [ScreenName.ZcashActivationDevice]: ZcashActivationParams;
  [ScreenName.ZcashActivationConfirmation]: ZcashActivationParams;
};

export type BaseNavigatorStackParamList = {
  [NavigatorName.Main]?: NavigatorScreenParams<MainNavigatorParamList> & {
    hideTabNavigation?: boolean;
  };
  [NavigatorName.MyLedger]?: NavigatorScreenParams<MyLedgerNavigatorStackParamList>;
  [NavigatorName.Discover]?: NavigatorScreenParams<DiscoverNavigatorStackParamList>;
  [NavigatorName.Web3HubTab]?: NavigatorScreenParams<Web3HubTabStackParamList>;
  [NavigatorName.BuyDevice]?: NavigatorScreenParams<BuyDeviceNavigatorParamList>;
  [ScreenName.NoDeviceWallScreen]: undefined;
  [ScreenName.PostBuyDeviceSetupNanoWallScreen]: undefined;

  [ScreenName.PostBuyDeviceScreen]: undefined;
  [ScreenName.PlatformApp]: {
    platform?: string;
    name?: string;
    mode?: string;
    currency?: string;
    account?: string;
    accountId?: NonAccountString;
    walletAccountId?: WalletApiAccountId;
    defaultCurrencyId?: string;
    defaultTicker?: string;
    customDappURL?: string;
    customDappUrl?: string;
    uri?: string;
    requestId?: string;
    sessionTopic?: string;
    chainId?: string;
    yieldId?: string;
    path?: string;
    goToURL?: string;
  };
  [NavigatorName.Web3Hub]: NavigatorScreenParams<Web3HubStackParamList>;
  [ScreenName.Recover]: RecoverRouteParams;
  [ScreenName.DeviceOnboardingRecover]: RecoverRouteParams;
  [ScreenName.LearnWebView]: {
    uri?: string;
  };
  [ScreenName.VerifyAccount]: {
    account: AccountLike;
    accountId?: AnyAccountId;
    parentId?: AccountId;
    title?: string;
    onSuccess: (_: AccountLike) => void;
    onError: (_: Error) => void;
    onClose: () => void;
  };
  [ScreenName.OperationDetails]: {
    accountId?: AnyAccountId;
    parentId?: AccountId | null;
    operation: Operation;
    disableAllLinks?: boolean;
    isSubOperation?: boolean;
    key?: OperationId;
  };
  [ScreenName.EditDeviceName]: {
    device: Device;
    deviceName: string;
    deviceInfo: DeviceInfo;
    onNameChange(name: string): void;
  };
  [ScreenName.MarketList]: MarketListRouteParams | undefined;
  [ScreenName.PortfolioOperationHistory]: undefined;
  [ScreenName.Account]: {
    account?: AccountLike;
    accountId?: AnyAccountId;
    parentId?: AccountId;
    currencyId?: string;
    currencyType?: "CryptoCurrency" | "TokenCurrency";
  };
  [ScreenName.ScanRecipient]: {
    accountId?: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    justScanned?: boolean;
    onScanned?: (address: string) => void;
    onScannedURI?: (result: DecodedURISchemePayment) => void;
  };
  [ScreenName.BleDevicePairingFlow]: undefined;
  [ScreenName.AnalyticsOperations]: {
    accountsIds: AnyAccountId[];
  };
  [ScreenName.ProviderList]: {
    accountId: AnyAccountId;
    accountAddress: string;
    currency: CryptoCurrency | TokenCurrency;
    type: "onRamp" | "offRamp";
  };

  [ScreenName.CurrencySettings]: {
    currencyId: string;
    headerTitle?: string;
  };
  [ScreenName.EditCurrencyUnits]: {
    currency: CryptoCurrency;
  };
  [NavigatorName.Settings]: NavigatorScreenParams<SettingsNavigatorStackParamList>;
  [NavigatorName.ReceiveFunds]?: NavigatorScreenParams<ReceiveFundsStackParamList>;
  [NavigatorName.Receive]?: NavigatorScreenParams<ReceiveNavigatorParamList>;
  [NavigatorName.SendFunds]: NavigatorScreenParams<SendFundsNavigatorStackParamList>;
  [NavigatorName.SendFlow]: {
    onClose?: () => void;
    params?: SendFlowInitParams;
  };
  [NavigatorName.SignMessage]: NavigatorScreenParams<SignMessageNavigatorStackParamList> & {
    onClose?: () => void;
  };
  [NavigatorName.SignTransaction]: NavigatorScreenParams<SignTransactionNavigatorParamList> & {
    onError: (err: Error) => void;
  };
  [NavigatorName.SignRawTransaction]: NavigatorScreenParams<SignRawTransactionNavigatorParamList> & {
    onError: (err: Error) => void;
  };
  [NavigatorName.Swap]?: NavigatorScreenParams<SwapNavigatorParamList>;
  [NavigatorName.Perps]?: NavigatorScreenParams<PerpsNavigatorParamList>;
  [NavigatorName.GlobalSearch]?: NavigatorScreenParams<GlobalSearchNavigatorParamList>;
  [NavigatorName.Earn]?: NavigatorScreenParams<EarnLiveAppNavigatorParamList>;
  [NavigatorName.Borrow]?: NavigatorScreenParams<BorrowLiveAppNavigatorParamList>;
  [NavigatorName.Predictions]?: NavigatorScreenParams<PredictionsLiveAppNavigatorParamList>;
  [NavigatorName.Freeze]: NavigatorScreenParams<FreezeNavigatorParamList>;
  [NavigatorName.Unfreeze]: NavigatorScreenParams<UnfreezeNavigatorParamList>;
  [NavigatorName.ClaimRewards]: NavigatorScreenParams<ClaimRewardsNavigatorParamList>;
  [NavigatorName.AddAccounts]?: Partial<NavigatorScreenParams<AddAccountsNavigatorParamList>> &
    CommonAddAccountNavigatorParamsList;
  [NavigatorName.RequestAccount]: NavigatorScreenParams<RequestAccountNavigatorParamList> & {
    onClose?: () => void;
  };
  [NavigatorName.Fees]: NavigatorScreenParams<FeesNavigatorParamsList>;
  [NavigatorName.Card]?: NavigatorScreenParams<PtxNavigatorParamList>;
  [NavigatorName.Exchange]?: NavigatorScreenParams<PtxNavigatorParamList>;
  [NavigatorName.ExchangeStack]: NavigatorScreenParams<ExchangeStackNavigatorParamList> & {
    mode?: "buy" | "sell";
  };
  [NavigatorName.PlatformExchange]: NavigatorScreenParams<PlatformExchangeNavigatorParamList>;
  [NavigatorName.AccountSettings]: NavigatorScreenParams<AccountSettingsNavigatorParamList>;
  [NavigatorName.PasswordAddFlow]?: NavigatorScreenParams<PasswordAddFlowParamList>;
  [NavigatorName.PasswordModifyFlow]?: NavigatorScreenParams<PasswordModifyFlowParamList>;
  [NavigatorName.NotificationCenter]: NavigatorScreenParams<NotificationCenterNavigatorParamList>;
  [NavigatorName.Accounts]: NavigatorScreenParams<AccountsNavigatorParamList>;
  [NavigatorName.WalletConnect]: NavigatorScreenParams<WalletConnectLiveAppNavigatorParamList>;
  [NavigatorName.CustomImage]: NavigatorScreenParams<CustomImageNavigatorParamList>;
  [NavigatorName.PostOnboarding]: NavigatorScreenParams<PostOnboardingNavigatorParamList>;
  [NavigatorName.CustomError]: NavigatorScreenParams<CustomErrorNavigatorParamList>;

  // Aleo
  [NavigatorName.AleoBondPublicFlow]: NavigatorScreenParams<AleoBondPublicFlowParamList>;
  [NavigatorName.AleoClaimUnbondFlow]: NavigatorScreenParams<AleoClaimUnbondFlowParamList>;
  [NavigatorName.AleoUnbondFlow]: NavigatorScreenParams<AleoUnbondFlowParamList>;

  // Zcash
  [NavigatorName.ZcashActivationFlow]: NavigatorScreenParams<ZcashActivationFlowParamList>;

  // Stacks
  [NavigatorName.StacksStakingFlow]: NavigatorScreenParams<StacksStakingFlowParamList>;
  [NavigatorName.StacksUnstakingFlow]: NavigatorScreenParams<StacksUnstakingFlowParamList>;

  // Polkadot
  [NavigatorName.PolkadotSimpleOperationFlow]: NavigatorScreenParams<PolkadotSimpleOperationFlowParamList>;
  [NavigatorName.PolkadotNominateFlow]: NavigatorScreenParams<PolkadotNominateFlowParamList>;
  [NavigatorName.PolkadotUnbondFlow]: NavigatorScreenParams<PolkadotUnbondFlowParamList>;
  [NavigatorName.PolkadotRebondFlow]: NavigatorScreenParams<PolkadotRebondFlowParamList>;
  [NavigatorName.PolkadotBondFlow]: NavigatorScreenParams<PolkadotBondFlowParamList>;

  // Algorand
  [NavigatorName.AlgorandOptInFlow]: NavigatorScreenParams<AlgorandOptInFlowParamList>;

  // Celo
  [NavigatorName.CeloWithdrawFlow]: NavigatorScreenParams<CeloWithdrawFlowParamList>;
  [NavigatorName.CeloRevokeFlow]: NavigatorScreenParams<CeloRevokeFlowFlowParamList>;
  [NavigatorName.CeloActivateFlow]: NavigatorScreenParams<CeloActivateFlowParamList>;
  [NavigatorName.CeloVoteFlow]: NavigatorScreenParams<CeloVoteFlowParamList>;
  [NavigatorName.CeloUnlockFlow]: NavigatorScreenParams<CeloUnlockFlowParamList>;
  [NavigatorName.CeloLockFlow]: NavigatorScreenParams<CeloLockFlowParamList>;
  [NavigatorName.CeloRegistrationFlow]: NavigatorScreenParams<CeloRegistrationFlowParamList>;
  // This is not a navigator
  [NavigatorName.CeloManageAssetsNavigator]: {
    params?: {
      account?: AccountLike;
      accountId?: AnyAccountId | null;
      parentId?: AccountId | null;
    };
  };

  // Cosmos
  [NavigatorName.CosmosDelegationFlow]: NavigatorScreenParams<CosmosDelegationFlowParamList>;
  [NavigatorName.CosmosRedelegationFlow]: NavigatorScreenParams<CosmosRedelegationFlowParamList>;
  [NavigatorName.CosmosUndelegationFlow]: NavigatorScreenParams<CosmosUndelegationFlowParamList>;
  [NavigatorName.CosmosClaimRewardsFlow]: NavigatorScreenParams<CosmosClaimRewardsFlowParamList>;

  // EVM
  [NavigatorName.EvmDelegationFlow]: NavigatorScreenParams<EvmDelegationFlowParamList>;
  [NavigatorName.EvmUndelegationFlow]: NavigatorScreenParams<EvmUndelegationFlowParamList>;
  [NavigatorName.EvmClaimRewardsFlow]: NavigatorScreenParams<EvmClaimRewardsFlowParamList>;
  [NavigatorName.EvmWithdrawFlow]: NavigatorScreenParams<EvmWithdrawFlowParamList>;
  [NavigatorName.EvmEditTransaction]: NavigatorScreenParams<EditTransactionParamList>;

  // Bitcoin edit transaction (RBF)
  [NavigatorName.BitcoinEditTransaction]: NavigatorScreenParams<BitcoinEditTransactionParamList>;

  // Solana
  [NavigatorName.SolanaDelegationFlow]: NavigatorScreenParams<SolanaDelegationFlowParamList>;

  // Stelar
  [NavigatorName.StellarAddAssetFlow]: NavigatorScreenParams<StellarAddAssetFlowParamList>;

  // Tezos
  [NavigatorName.TezosDelegationFlow]: NavigatorScreenParams<TezosDelegationFlowParamList>;
  [NavigatorName.TezosStakeFlow]: NavigatorScreenParams<TezosStakeFlowParamList>;
  [NavigatorName.TezosUnstakeFlow]: NavigatorScreenParams<TezosUnstakeFlowParamList>;

  // Internet Computer
  [NavigatorName.InternetComputerStakingFlow]: NavigatorScreenParams<InternetComputerStakingFlowParamList>;
  [NavigatorName.InternetComputerNeuronManageFlow]: NavigatorScreenParams<InternetComputerNeuronManageFlowParamList>;

  // Tron
  [NavigatorName.TronVoteFlow]: NavigatorScreenParams<TronVoteFlowParamList>;

  // Xrp
  [ScreenName.XrpAddTokenSelectToken]: {
    accountId: AnyAccountId;
  };
  [NavigatorName.XrpAddTokenFlow]: NavigatorScreenParams<XrpAddTokenFlowParamList>;
  [NavigatorName.XrpManageTokenFlow]: NavigatorScreenParams<XrpManageTokenFlowParamList>;

  // Hedera
  [NavigatorName.HederaAssociateTokenFlow]: NavigatorScreenParams<HederaAssociateTokenFlowParamList>;
  [NavigatorName.HederaDelegationFlow]: NavigatorScreenParams<HederaDelegationFlowParamList>;
  [NavigatorName.HederaUndelegationFlow]: NavigatorScreenParams<HederaUndelegationFlowParamList>;
  [NavigatorName.HederaRedelegationFlow]: NavigatorScreenParams<HederaRedelegationFlowParamList>;
  [NavigatorName.HederaClaimRewardsFlow]: NavigatorScreenParams<HederaClaimRewardsFlowParamList>;

  // Canton
  [NavigatorName.CantonOnboard]: NavigatorScreenParams<CantonOnboardAccountParamList>;

  // Concordium
  [NavigatorName.ConcordiumOnboard]: NavigatorScreenParams<ConcordiumOnboardAccountParamList>;

  [ScreenName.DeviceConnect]: {
    appName?: string;
    requireLatestFirmware?: boolean;
    allowPartialDependencies?: boolean;
    allowNonOnboardedDevice?: boolean;
    skipAppInstallIfNotFound?: boolean;
    onSuccess: (result: AppResult) => void;
    onClose: () => void;
  };
  [ScreenName.PerpsSign]: {
    appName: string | undefined;
    appOptions?: {
      requireLatestFirmware: boolean;
      allowPartialDependencies: boolean;
      skipAppInstallIfNotFound: boolean;
    };
    signFactory: (device: Device) => Promise<PerpsSignResult>;
    onSuccess: (result: PerpsSignResult) => void;
    onError: (error: Error) => void;
    onCancel: () => void;
  };
  [ScreenName.PerpsDeposit]: PerpsDepositUiParams;
  [ScreenName.PerpsWithdraw]: PerpsWithdrawUiParams;
  [ScreenName.PerpsTransactionSigned]: PerpsTransactionSignedParams;
  [ScreenName.PredictionsOrderResult]: { orderId: number };
  [ScreenName.DeeplinkInstallAppDeviceSelection]: {
    appKey: string;
  };
  [NavigatorName.NoFundsFlow]: NavigatorScreenParams<NoFundsNavigatorParamList>;
  [NavigatorName.StakeFlow]: NavigatorScreenParams<StakeNavigatorParamList>;

  [ScreenName.RedirectToOnboardingRecoverFlow]: undefined;

  [NavigatorName.AnalyticsOptInPrompt]: NavigatorScreenParams<AnalyticsOptInPromptNavigatorParamList>;
  [ScreenName.MockedAddAssetButton]: undefined;

  [ScreenName.MockedWalletScreen]: undefined;

  // WALLET SYNC
  [NavigatorName.WalletSync]: NavigatorScreenParams<WalletSyncNavigatorStackParamList>;

  [ScreenName.MockedModularDrawer]: undefined;

  [ScreenName.FirmwareUpdate]: {
    deviceInfo?: DeviceInfo | null;
    firmwareUpdateContext?: FirmwareUpdateContext | null;
    device?: Device | null;
    onBackFromUpdate: FirmwareUpdateProps["onBackFromUpdate"];
    isBeforeOnboarding?: boolean;
    isDeviceOnboarded?: boolean;
  };
  [ScreenName.OsUpdate]: {
    device: DmkDevice;
    mode?: OsUpdateFlowMode;
  };
  [NavigatorName.LandingPages]: NavigatorScreenParams<LandingPagesNavigatorParamList>;
  [ScreenName.Portfolio]: undefined;
  [NavigatorName.DeviceSelection]?: Partial<
    NavigatorScreenParams<DeviceSelectionNavigatorParamsList>
  >;
  [NavigatorName.AssetDetail]?: NavigatorScreenParams<AssetDetailNavigatorParamsList>;
  [NavigatorName.Assets]?: Partial<NavigatorScreenParams<AssetsNavigatorParamsList>>;
  [NavigatorName.Analytics]?: Partial<NavigatorScreenParams<AnalyticsNavigatorParamsList>>;
  [NavigatorName.OperationsHistory]?: NavigatorScreenParams<OperationsHistoryNavigatorParamsList>;
  [NavigatorName.SwapSubScreens]?: NavigatorScreenParams<SwapSubScreensNavigatorParamList>;
  [NavigatorName.MyWallet]?: NavigatorScreenParams<MyWalletNavigatorStackParamList>;
  [NavigatorName.AgentIntent]?: NavigatorScreenParams<AgentIntentNavigatorParamList>;
  [NavigatorName.BackupHub]?: NavigatorScreenParams<BackupHubNavigatorParamList>;
  [ScreenName.LedgerSyncDeepLinkHandler]: undefined;
  [ScreenName.LiveAppModal]: undefined;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends BaseNavigatorStackParamList {}
  }
}
