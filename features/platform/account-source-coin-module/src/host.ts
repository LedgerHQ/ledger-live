import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountReceive } from "@domain/entity-account-receive";
import type { AssetInfo, Balance, Page, Stake } from "@ledgerhq/coin-module-framework/api/types";

type CoinModuleTokenResolver = {
  /** The id of the token an asset stands for; absent or `undefined` for an asset that is not a listed token. */
  getTokenId?(asset: AssetInfo): Promise<string | undefined>;
};

/** What the source needs of one currency's coin module to read a balance. */
export type CoinModuleBalanceApi = CoinModuleTokenResolver & {
  /** The balances of an account: its address, or its xpub for a utxo currency. */
  getBalance(subject: string): Promise<Balance[]>;
  /** The native entries are disjoint parts of the account, to be summed, instead of one entry carrying the account. */
  partitionsNativeBalance?: boolean;
};

/** One operation as a coin module lists it, in the smallest unit of its asset. */
export type CoinModuleOperation = {
  /** Unique among the operations of the account. */
  id: string;
  type: string;
  senders: string[];
  recipients: string[];
  /** Signed: negative when the account got back more than it sent. Ignored on a failed transaction. */
  value: bigint;
  asset: AssetInfo;
  details?: Record<string, unknown>;
  tx: {
    hash: string;
    block: { height: number };
    fees: bigint;
    /** The address that paid the fees; absent when the module does not know, none of the senders then paid. */
    feesPayer?: string;
    date: Date;
    failed: boolean;
  };
};

/** A falsy `next` ends the list. */
export type CoinModuleOperationsPage = {
  items: CoinModuleOperation[];
  next?: string;
};

/** What the source needs of one currency's coin module to read operations. */
export type CoinModuleOperationsApi = CoinModuleTokenResolver & {
  /** One page of the operations of an account, newest first; `limit` is a soft one the host may lower. */
  listOperations(
    subject: string,
    options: { cursor?: string; limit?: number },
  ): Promise<CoinModuleOperationsPage>;
};

/** Coin-modules ADR-079: a missing field is unknown. */
export type CoinModuleAccountStatus = {
  /** Activated on its network, so it can receive and send; only on chains that need it, and it can be lost. */
  activated?: boolean;
  /** Ever used: a transaction, or a balance of any asset. */
  used?: boolean;
};

export type CoinModuleAccountStatusApi = {
  getAccountStatus(key: string, signal?: AbortSignal): Promise<CoinModuleAccountStatus>;
};

export type CoinModuleStakingApi = {
  getStakes(subject: string, options?: { cursor?: string }): Promise<Page<Stake>>;
};

/** What the source takes from the coin modules, implemented by the app on top of its registry. */
export type CoinModuleHost = {
  /** Synchronous: whether a coin module is registered for the currency, loaded or not. */
  isCurrencySupported(currencyId: string): boolean;
  /** The address an account-based coin module reads, from the descriptor key; it rejects a key its family is not keyed on. Absent, the key is the address. */
  addressOf?(currencyId: string, key: string): Promise<string>;
  /** Synchronous: whether the currency's coin module reads a whole utxo account from its xpub. Absent, no utxo account is served: a coin module reads one address, not an xpub. */
  readsXpub?(currencyId: string): boolean;
  /** The coin module of the currency, loaded on first use; `undefined` when it does not implement the balance read. */
  getApi(currencyId: string): Promise<CoinModuleBalanceApi | undefined>;
  /** Synchronous: whether the currency's coin module pages its operations newest first. Absent, no operations are served. */
  paginatesOperations?(currencyId: string): boolean;
  /** The coin module of the currency, loaded on first use; `undefined` when it does not implement the operations read. */
  getOperationsApi?(currencyId: string): Promise<CoinModuleOperationsApi | undefined>;
  getAccountStatusApi?(currencyId: string): Promise<CoinModuleAccountStatusApi | undefined>;
  getStakingApi?(currencyId: string): Promise<CoinModuleStakingApi | undefined>;
  /** Synchronous: whether the account receives on its descriptor key, shown by the device at the descriptor path. Absent, no receive is served. */
  isReceiveFromDescriptor?(descriptor: AccountDescriptor): boolean;
  /** The receive of an account `isReceiveFromDescriptor` accepts, read from its descriptor with no network. */
  receiveFromDescriptor?(descriptor: AccountDescriptor): AccountReceive;
  receiveGates?(currencyId: string): { hasAccountGate: boolean; hasAssetGate: boolean } | undefined;
  tokenParentId?(assetId: string): Promise<string | undefined>;
  blacklistedTokenIds?(): readonly string[];
};
