import type {
  Account,
  AccountBridge,
  AccountBridgeExtensions,
  AccountLike,
  AccountRaw,
  AnyMessage,
  AddressValidationCurrencyParameters,
  CurrencyBridge,
  Operation,
  TransactionCommon,
  TransactionCommonRaw,
  TransactionStatusCommon,
  TransactionStatusCommonRaw,
  Xpub,
} from "@ledgerhq/types-live";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AccountContext } from "@domain/entity-account-context";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountReceive } from "@domain/entity-account-receive";
import type { AccountExistence } from "@domain/entity-account-existence";
import type { AccountGate, AssetGate } from "@domain/entity-account-gate";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { AccountCandidate } from "@features/platform-account-discovery";
import type { AccountCompletionEvent } from "@features/platform-account-discovery/descriptor";
import type { Transaction as WalletAPITransaction } from "@ledgerhq/wallet-api-core";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { CoinModuleImpl } from "@ledgerhq/coin-module-framework/api/index";
import type { HoldingsCoinModuleApi } from "@ledgerhq/account-module-holdings";
import type BigNumber from "bignumber.js";
import type Prando from "prando";
import type { Observable } from "rxjs";
import type Transport from "@ledgerhq/hw-transport";
import type { Resolver } from "../hw/getAddress/types";
import type { SignMessage } from "../hw/signMessage/types";
import type {
  AccountRawAssignHooks,
  CoinFrameworkSigner,
} from "../bridge/generic-coin-framework/types";
import type { SponsoredCoinApi } from "../bridge/generic-coin-framework/sponsored";
export type { CoinFrameworkSigner };

export type MessageSignerModule = {
  signMessage: SignMessage;
  prepareMessageToSign?: (opts: { account: Account; message: string }) => AnyMessage;
  prepareBinaryMessageToSign?: (opts: { account: Account; messageHex: string }) => AnyMessage;
};

export type TransactionModule<
  T extends TransactionCommon = any,
  U extends TransactionStatusCommon = TransactionStatusCommon,
  A extends Account = any,
  TRaw extends TransactionCommonRaw = any,
  URaw extends TransactionStatusCommonRaw = TransactionStatusCommonRaw,
> = {
  fromTransactionRaw(raw: TRaw): T;
  toTransactionRaw(tx: T): TRaw;
  formatTransaction(tx: T, account: A): string | Promise<string>;
  fromTransactionStatusRaw?(raw: URaw): U;
  toTransactionStatusRaw?(status: U): URaw;
  formatTransactionStatus?(tx: T, status: U, mainAccount?: A): string;
};

export type DeviceTransactionFieldBase = { type: string; label: string };

export type DeviceTransactionConfigFn<
  T extends TransactionCommon = any,
  U extends TransactionStatusCommon = any,
  A extends Account = any,
  P extends DeviceTransactionFieldBase = DeviceTransactionFieldBase,
> = (arg: {
  account: AccountLike<A>;
  parentAccount: A | null | undefined;
  transaction: T;
  status: U;
}) => Promise<P[]>;

export type WalletApiAdapterModule<
  W extends WalletAPITransaction = WalletAPITransaction,
  A extends Account = Account,
> = {
  getWalletAPITransactionSignFlowInfos(input: {
    walletApiTransaction: W;
    account: AccountLike<A>;
  }): {
    canEditFees: boolean;
    hasFeesProvided: boolean;
    liveTx: Partial<TransactionCommon>;
  };
};

export type PlatformAdapterModule = {
  getPlatformTransactionSignFlowInfos: (
    tx: any,
    account: AccountLike,
  ) => {
    canEditFees: boolean;
    hasFeesProvided: boolean;
    liveTx: Partial<TransactionCommon>;
  };
};

export type AccountModule<A extends Account = Account> = {
  injectGetAddressParams?(account: A): Record<string, unknown> | undefined;
  injectShieldedGetAddressParams?(account: A): Record<string, unknown>;
  [key: string]: unknown;
};

export type MockBridgeModule<
  T extends TransactionCommon = any,
  A extends Account = any,
  U extends TransactionStatusCommon = TransactionStatusCommon,
  O extends Operation = any,
  R extends AccountRaw = AccountRaw,
> = {
  currencyBridge: CurrencyBridge;
  accountBridge: AccountBridge<T, A, U, O, R>;
  loadCoinConfig?: () => void;
};

export type MockAccountModule<A extends Account = Account> = {
  genAccountEnhanceOperations?(account: A, rng: Prando): A;
  postSyncAccount?(account: A): A;
  postScanAccount?(account: A, opts?: { isEmpty?: boolean }): A;
};

export type FamilySetup<
  T extends TransactionCommon = any,
  A extends Account = any,
  U extends TransactionStatusCommon = TransactionStatusCommon,
  O extends Operation = any,
  R extends AccountRaw = AccountRaw,
> = {
  bridge?: {
    currencyBridge: CurrencyBridge;
    accountBridge: AccountBridge<T, A, U, O, R>;
  };
  resolver?: Resolver;
  messageSigner?: MessageSignerModule;
  /** The descriptor of a discovery candidate, when the family is not known by the address `resolver` gives (UTXO, Hedera). */
  deriveAccountDescriptor?: DeriveAccountDescriptor;
  /** The device step after selection that makes a discovered descriptor addable (Aleo: its view key); the loader's `accountCompletion` announces it. */
  completeAccountDescriptors?: CompleteAccountDescriptors;
  /** How the legacy `Account.seedIdentifier` is read for the family; the generic public key read when absent. */
  legacySeed?: LegacySeedHook;
};

/** A family's deviation from the generic seed identifier read, for the legacy `Account` only. */
export type LegacySeedHook = {
  /** Casper's generic signer exposes the algorithm-tagged address as its publicKey. */
  readonly identifierFrom?: "address" | "publicKey";
};

/** Emits `waiting` for each account, then its progress, `failed` for an account another seed derives; rethrows any other error but a refusal, so a disconnect reaches the Device Intent's retry. */
export type CompleteAccountDescriptors = (
  runOnTransport: RunOnTransport,
  currency: CryptoCurrency,
  selected: readonly AccountDescriptor[],
) => Observable<AccountCompletionEvent>;

/** Synchronous, so a flow knows a family has a completion step without loading its setup. */
export type AccountCompletionMeta = {
  /** Picks the generic copy of the step; a closed union, grown per need. */
  readonly kind: "viewKey";
};

/** Runs a device job on a transport, with the derivation's abort signal for the job to check between its device reads. */
export type RunOnTransport = <T>(
  job: (transport: Transport, signal: AbortSignal) => Observable<T>,
) => Observable<T>;

/** An account looked up from a key (Hedera): while the key lists more accounts after it, an empty one does not count toward the gap limit. */
export type LookedUpDescriptor = {
  readonly descriptor: AccountDescriptor;
  readonly keyHasMoreAccounts: boolean;
};

/** `null` ends the mode, as the legacy scan's iterate (Hedera past the accounts of its key); once aborted, a derivation starts no further device read, and the caller keeps the device until the one running settles. */
export type DeriveAccountDescriptor = (
  runOnTransport: RunOnTransport,
  currency: CryptoCurrency,
  candidate: AccountCandidate,
) => Observable<AccountDescriptor | LookedUpDescriptor | null>;

export type ValidateAddressFn = (
  address: string,
  parameters: Partial<AddressValidationCurrencyParameters>,
) => Promise<boolean>;

export type StakeDepositEstimate =
  | Readonly<{ kind: "estimated"; maxAmount: BigNumber }>
  | Readonly<{ kind: "unavailable"; reason: string }>;

/** How a family keeps its account context in the legacy id's custom data (Aleo: the view key). */
export type LegacyAccountContext = {
  toCustomData(context: AccountContext): string | undefined;
  fromCustomData(customData: Xpub): AccountContext;
};

/** A family whose descriptor key holds the legacy account's address and its seed identifier (Hedera: the account id and the device public key). */
export type CompositeAccountKey = {
  /** `undefined` when the seed identifier is not what the key holds. */
  keyOf(parts: { freshAddress: string; seedIdentifier?: string | undefined }): string | undefined;
  /** `undefined` for a key this family does not write. */
  partsOf(key: Xpub): { freshAddress: string; seedIdentifier: string } | undefined;
};

export type CoinModuleLoader<
  T extends TransactionCommon = any,
  A extends Account = any,
  U extends TransactionStatusCommon = TransactionStatusCommon,
  O extends Operation = any,
  R extends AccountRaw = AccountRaw,
  W extends WalletAPITransaction = WalletAPITransaction,
  TRaw extends TransactionCommonRaw = any,
  URaw extends TransactionStatusCommonRaw = TransactionStatusCommonRaw,
> = {
  family: string;
  /** Currencies this loader supports. */
  supportedCoins: string[]; // TO BE REPLACED soon by branded id
  /** How an account of this family is identified as an AccountDescriptor. */
  accountDescriptorType: AccountDescriptor["type"];
  /** Synchronous: for a family whose legacy id keeps its account context as custom data. */
  legacyAccountContext?: LegacyAccountContext;
  /** Synchronous: for a family whose descriptor key holds more than the address. */
  compositeAccountKey?: CompositeAccountKey;
  loadSetup: () => Promise<FamilySetup<T, A, U, O, R>>;
  /** Set when the family's setup has `completeAccountDescriptors`. */
  accountCompletion?: AccountCompletionMeta;
  loadTransaction: () => Promise<TransactionModule<T, U, A, TRaw, URaw>>;
  loadDeviceTxConfig?: () => Promise<DeviceTransactionConfigFn<T, any, A>>;
  loadWalletApiAdapter?: () => Promise<WalletApiAdapterModule<W, A>>;
  loadPlatformAdapter?: () => Promise<PlatformAdapterModule>;
  loadAccount?: () => Promise<AccountModule<A>>;
  loadMockBridge?: () => Promise<MockBridgeModule<T, A, U, O, R>>;
  loadMockAccount?: () => Promise<MockAccountModule<A>>;
  loadSigner?: () => Promise<CoinFrameworkSigner>;
  loadBridgeExtensions?: () => Promise<AccountBridgeExtensions<T>>;
  loadBridgeApi?: () => Promise<BridgeApi | ((currency: CryptoCurrency) => BridgeApi)>;
  loadAccountRawAssign?: () => Promise<AccountRawAssignHooks>;
  /** The address of an account from its public key, its descriptor key; for a family whose descriptor is keyed on the public key. */
  loadAddressFromKey?: () => Promise<(publicKey: string) => string>;
  /** Where an account receives, when not on the `freshAddress` the device shows. */
  loadAccountReceive?: () => Promise<(account: A) => AccountReceive>;
  /** Whether the account was ever used, where `defaultAccountExistence` is wrong. */
  loadAccountExistence?: () => Promise<(account: A) => AccountExistence>;
  /** What the account must do on chain before it transacts, whatever the asset; no gate, and no sync, when absent. */
  loadAccountGate?: () => Promise<(account: A) => AccountGate | null>;
  /** Whether the account must activate a token of its network before holding it; no gate when absent. */
  loadAssetGate?: () => Promise<(account: A, token: TokenCurrency) => AssetGate | null>;
  /**
   * Both generics are `any`: the registry is heterogeneous and cannot name one memo / `TxData`
   * instantiation for every family. Pinning `TxDataType` (its default is `TxDataNotSupported`) would
   * make a module that declares its own — coin-tron's `TronTxData`, say — unassignable, because the
   * API's methods take the intent as a parameter and so are contravariant in it.
   *
   * The impl type rather than the full contract: a module may omit the capabilities its chain has
   * none of, and `getCoinModuleApi` backfills them through `withDefaults`.
   */
  loadLocalApi?: () => Promise<(currencyId: string) => CoinModuleImpl<any, any> & BridgeApi>;
  /**
   * `false` when the local api must not answer the app's account data: its `getBalance` misses
   * assets the legacy sync shows (Filecoin's ERC-20 tokens). The account data layer then leaves the
   * family's accounts to FullSync, while `loadLocalApi` stays reachable. Served when absent.
   */
  localApiServesAccountData?: boolean;
  /** Serves the accounts keyed on an extended public key, through the UTXO account module. */
  loadUtxoCoinModule?: () => Promise<HoldingsCoinModuleApi>;
  /** Kept off `loadLocalApi` so the main coin-module api stays the generic `CoinModuleImpl` contract. */
  loadSponsoredApi?: () => Promise<(currencyId: string) => SponsoredCoinApi>;
  loadStakeDepositEstimate?: () => Promise<(account: A) => Promise<StakeDepositEstimate>>;
};
