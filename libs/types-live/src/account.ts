import type BigNumber from "bignumber.js";
import type { CryptoCurrency, CryptoOrTokenCurrency, TokenCurrency } from "./currency";
import type { OperationRaw, Operation } from "./operation";
import type { DerivationMode } from "./derivation";
import type {
  AccountId,
  AnyAccountId,
  OperationId,
  TokenAccountId,
  TokenCurrencyId,
  Xpub,
} from "./brandedStrings";
import type { SwapOperation, SwapOperationRaw } from "./swap";
import { ProtoNFT, ProtoNFTRaw } from "./nft";

export type GranularityId = "HOUR" | "DAY" | "WEEK";

// the cache is maintained for as many granularity as we need on Live.
// it's currently an in memory cache so there is no problem regarding the storage.
// in future, it could be saved and we can rethink how it's stored (independently of how it's in memory)
export type BalanceHistoryCache = Record<GranularityId, BalanceHistoryDataCache>;

// the way BalanceHistoryDataCache works is:
// - a "cursor" date which is the "latestDate" representing the latest datapoint date. it's null if it never was loaded or if it's empty.
// - an array of balances. balances are stored in JSNumber even tho internally calculated with bignumbers because we want very good perf. it shouldn't impact imprecision (which happens when we accumulate values, not when presenting to user)
// there are as much value in that array as there are historical datapoint for a given account.
// each time an account will sync, it potentially update it by adding a datapoint and possibility updating the cursor in that case.
export type BalanceHistoryDataCache = {
  latestDate: number | null | undefined;
  balances: number[];
};

/**
 * Compressed balance entry: either an absolute balance value (number)
 * or an RLE tuple [value, count], where `value` is an absolute balance
 * and `count` is how many times it repeats consecutively.
 * RLE tuples compress sequences of 2+ identical values.
 */
export type CompressedBalanceEntry = number | [number, number];

/**
 * Compressed version of BalanceHistoryDataCache
 * Uses absolute balance values with optional RLE compression.
 * This format is used in *Raw types for storage optimization.
 */
export type CompressedBalanceHistoryDataCache = {
  latestDate: number | null | undefined;
  // Balances are stored as absolute values (no delta encoding).
  // RLE tuples [value, count] compress sequences of 2+ identical values.
  // Empty array if no data.
  balances: CompressedBalanceEntry[];
};

/**
 * Compressed version of BalanceHistoryCache
 * Used in *Raw types for storage optimization
 */
export type CompressedBalanceHistoryCache = Record<
  GranularityId,
  CompressedBalanceHistoryDataCache
>;

/**
 * One row of an account's balance breakdown: a pool of one asset inside one account.
 * Rows partition the account balance: `balance === Σ value`. The spendable part of a row is
 * `value − locked`. A row is identified by `pool` and `private` together.
 */
export type AccountBalance = {
  value: BigNumber;
  /** The non-spendable part of `value`, including funds committed to pending operations. */
  locked?: BigNumber;
  /** A family-defined pool id, opaque to the wallet. */
  pool?: string;
  /** The row is held privately and is not visible on-chain. */
  private?: boolean;
};

export type AccountBalanceRaw = {
  value: string;
  locked?: string;
  pool?: string;
  private?: boolean;
};

/** Legacy, like `Account`: tokens are rows of each `account-*` entity, see https://github.com/LedgerHQ/ledger-live/tree/develop/docs/account-models. A token belongs to an Account and share the parent account address */
export type TokenAccount = {
  type: "TokenAccount";
  id: TokenAccountId;
  // id of the parent account this token account belongs to
  parentId: AccountId;
  token: TokenCurrency;
  // broken down per pool in `balances`
  balance: BigNumber;
  spendableBalance: BigNumber;
  // per-pool breakdown of `balance`, filled at every sync
  balances?: AccountBalance[];
  creationDate: Date;
  operationsCount: number;
  operations: Operation[];
  pendingOperations: Operation[];
  // Cache of balance history that allows a performant portfolio calculation.
  // currently there are no "raw" version of it because no need to at this stage.
  // could be in future when pagination is needed.
  balanceHistoryCache: BalanceHistoryCache;
  // Swap operations linked to this account
  swapHistory: SwapOperation[];
};

/** */
export type Address = {
  address: string;
  derivationPath: string;
};

/**
 * Whether an account is fully operational, as a generic cross-chain projection.
 * `ready` is false when a chain-specific precondition is unmet (e.g. a Tezos account
 * whose public key is not yet revealed on-chain), with `reason` describing why.
 * Populated per-family during sync via `BridgeApi.getAccountReadiness`; left undefined
 * for families that don't provide it (consumers treat undefined as ready/unknown).
 */
export type AccountReadiness = {
  ready: boolean;
  reason?: string;
};

/**
 * What the generic sync still has to read of an account's history, kept between two syncs. Only a
 * family that opts in through `syncsHistoryOnStateChange` gets one. It is internal to the sync: no
 * screen reads it.
 * - `failed`: the last history read threw, the stored operations were kept. `failedSince` is the time
 *   (ms) of the first failure of the run: past one hour the failure is no longer tolerated;
 * - `unexplained`: the state changed but the history brought nothing new. `since` is the time (ms)
 *   of the first such read and `spendableBalance` the spendable balance it was seen on, with
 *   `balance` the total when that spendable balance is zero (the total then tells a change);
 * - `confirm`: one more read after new operations, to catch the ones that land late. `minHeight`
 *   is the height the read that found them started from, so the confirmation reads the same range.
 *   `unsettledSince` is the time (ms) a read first returned an operation whose outcome the indexer
 *   had not recorded: the range is read again until the outcome shows or one hour has passed;
 * - `pools`: no history to read, only staking pools to look at (`validatorIds`, `listing`).
 * `validatorIds` are validators that new staking operations named and the stored positions lack:
 * the next sync reads them as known validators, on the node, until one shows a position or one
 * hour has passed since `validatorsSince`. `listing` asks the next sync to list the pools once.
 */
export type HistoryRecheck = {
  reason: "failed" | "unexplained" | "confirm" | "pools";
  since?: number;
  spendableBalance?: string;
  balance?: string;
  minHeight?: number;
  validatorIds?: string[];
  validatorsSince?: number;
  listing?: boolean;
  unsettledSince?: number;
  failedSince?: number;
};

export type AccountModuleRecord = { state?: { version: number; data: unknown } };

/**
 * Legacy: new code takes an `AccountDescriptor` and reads `account-*` entities, see https://github.com/LedgerHQ/ledger-live/tree/develop/docs/account-models.
 *
 * Account type is the main level account of a blockchain currency.
 * Each family maybe need an extra field, to solve this, you can have some subtyping like this:


    export type BitcoinAccount = Account & { bitcoinResources: BitcoinResources }

and all parts where we would need it, we would need to cast,

    const bitcoinAccount = account as BitcoinAccount;

and that BitcoinAccount type would be part of a coin integration family specific indeed.
 */
export type Account = {
  type: "Account";
  // unique account identifier
  id: AccountId;
  // a unique way to identify a seed the account was associated with
  // it MUST be different between 2 seeds
  // but it is not necessarily the same between 2 accounts (if possible – not always possible)
  // in BTC like accounts, we use pubKey(purpose'/coinType')
  // For other accounts that don't have sub derivation, we have used the account address
  seedIdentifier: string;
  // account xpub if available
  xpub?: Xpub;
  // Identify the derivation used. it allows us to map this to a derivation scheme.
  // example of values: segwit | unsplit | segwit_unsplit | mew | eth_mew (eg for etc accounts on eth)
  // the special value of '' means it's bip44 with purpose 44.
  /** @deprecated The descriptor path tells the mode: coin logic reads the path, a UI label is the `DerivationTag` of `selectAccountDerivationTag` (`@domain/entity-account`). */
  derivationMode: DerivationMode;
  // the iterated number to derive the account in a given derivationMode config
  // in context of bip44, it would be the account field of bip44 ( m/purpose'/cointype'/account' )
  index: number;
  // next receive address. to be used to display to user.
  freshAddress: string;
  // The path linked to freshAddress. to be used to validate with the device if it corresponds to freshAddress.
  // example: 44'/0'/0'/0/0
  freshAddressPath: string;
  // says if the account essentially "exists". an account has been used in the past, but for some reason the blockchain finds it empty (no ops, no balance,..)
  used: boolean;
  // generic, cross-chain readiness projection (see AccountReadiness)
  readiness?: AccountReadiness;
  // next account sequence (nonce). Present only when the family opts in via accountSequenceSupported.
  sequence?: number;
  // history the generic sync has yet to read. Present only when the family opts in via syncsHistoryOnStateChange.
  historyRecheck?: HistoryRecheck;
  // account balance in satoshi, broken down per pool in `balances`
  balance: BigNumber;
  // part of the balance that can effectively be spent
  spendableBalance: BigNumber;
  // per-pool breakdown of `balance` (native rows), filled at every sync
  balances?: AccountBalance[];
  // date the account started "existing", essentially the date of the older tx received/done of this account
  // It is equal to Date.now() for EMPTY accounts because empty account don't really "exists"
  creationDate: Date;
  // the last block height currently synchronized
  blockHeight: number;
  // ------------------------------------- Specific account fields
  // currency of this account
  currency: CryptoCurrency;
  // Some blockchains may use a different currency than the main one to pay fees
  feesCurrency?: CryptoCurrency | TokenCurrency | undefined;
  // The total number of operations (operations[] can be partial)
  operationsCount: number;
  // lazy list of operations that exists on the blockchain.
  operations: Operation[];
  // pending operations that has been broadcasted but are not yet in operations
  // this is for optimistic updates UI. the Operation objects are temporary and
  // might not be the real one that will arrives on operations array.
  // only Operation#id needs to be guaranteed the same.
  // the array resulting of pendingOperations.concat(operations)
  // is guaranteed to contains unique ops (by id) at any time and also is time DESC sorted.
  pendingOperations: Operation[];
  // used to know when the last sync happened
  lastSyncDate: Date;
  // An account can have sub accounts.
  // A sub account can be either a token account or a child account in some blockchain.
  // They are attached to the parent account in the related blockchain.
  // CONVENTION:
  // a TokenAccount (or SubAccount, formerly) is living inside an Account but is not an entity on its own,
  // therefore, there is no .parentAccount in it, which will means you will need to always have a tuple of (parentAccount, account)
  // we will use the naming (parentAccount, account) everywhere because a sub account is not enough and you need the full context with this tuple.
  // These are two valid examples:
  // I'm inside a ZRX token account of Ethereum 1: { parentAccount: Ethereum 1, account: ZRX }
  // I'm just inside the Ethereum 1: { account: Ethereum 1, parentAccount: undefined }
  // "account" is the primary account that you use/select/view. It is a `AccountLike`.
  // "parentAccount", if available, is the contextual account. It is a `?Account`.
  subAccounts?: TokenAccount[];
  // Cache of balance history that allows a performant portfolio calculation.
  // currently there are no "raw" version of it because no need to at this stage.
  // could be in future when pagination is needed.
  balanceHistoryCache: BalanceHistoryCache;
  // On some blockchain, an account can have resources (gained, delegated, ...)
  // Swap operations linked to this account
  swapHistory: SwapOperation[];
  // Ids of operations broadcast by a sell flow; they cannot be sped up or cancelled
  sellOperationIds?: OperationId[];
  // Hash used to discard tx history on sync
  syncHash?: string | undefined;
  accountModule?: AccountModuleRecord;
  // Array of NFTs computed by diffing NFTOperations ordered from newest to oldest
  nfts?: ProtoNFT[];
};

/** Legacy, like `Account`, see https://github.com/LedgerHQ/ledger-live/tree/develop/docs/account-models. One of the Account type */
export type AccountLike<A extends Account = Account> = A | TokenAccount;

/**
 * An array of AccountLikes
 */
export type AccountLikeArray = AccountLike[] | TokenAccount[] | Account[];

/** */
export type TokenAccountRaw = {
  type: "TokenAccountRaw";
  id: TokenAccountId;
  parentId: AccountId;
  tokenId: TokenCurrencyId;
  creationDate?: string;
  operationsCount?: number;
  operations: OperationRaw[];
  pendingOperations: OperationRaw[];
  balance: string;
  spendableBalance?: string;
  balances?: AccountBalanceRaw[];
  // Compressed format for storage optimization (backward compatible: accepts both formats)
  balanceHistoryCache?: CompressedBalanceHistoryCache | BalanceHistoryCache;
  swapHistory?: SwapOperationRaw[];
};

/** */
export type AccountRaw = {
  id: AccountId;
  seedIdentifier: string;
  xpub?: Xpub;
  derivationMode: DerivationMode;
  index: number;
  freshAddress: string;
  freshAddressPath: string;
  name?: string;
  used?: boolean;
  readiness?: AccountReadiness;
  sequence?: number;
  historyRecheck?: HistoryRecheck;
  balance: string;
  spendableBalance?: string;
  balances?: AccountBalanceRaw[];
  blockHeight: number;
  creationDate?: string;
  operationsCount?: number;
  // this is optional for backward compat
  // ------------------------------------- Specific raw fields
  currencyId: string;
  feesCurrencyId?: string;
  operations: OperationRaw[];
  pendingOperations: OperationRaw[];
  /** Not persisted; kept optional for backward compat when reading old data */
  lastSyncDate?: string;
  subAccounts?: TokenAccountRaw[];
  // Compressed format for storage optimization (backward compatible: accepts both formats)
  balanceHistoryCache?: CompressedBalanceHistoryCache | BalanceHistoryCache;
  swapHistory?: SwapOperationRaw[];
  sellOperationIds?: OperationId[];
  syncHash?: string | undefined;
  accountModule?: AccountModuleRecord;
  nfts?: ProtoNFTRaw[];
};

/** */
export type AccountRawLike = AccountRaw | TokenAccountRaw;

/** */
export type AccountIdParams = {
  type: string;
  version: string;
  currencyId: string;
  xpubOrAddress: Xpub;
  derivationMode: DerivationMode;
  customData?: Xpub;
};

/**
 * This represent the user's data part of an account which contains all user's custom information that aren't part of on-chain data
 * The object is serializable.
 */
export type AccountUserData = {
  // the Account#id
  id: AnyAccountId;
  // user's name for this account
  name: string;
};

export function getCurrencyForAccount(account: AccountLike): CryptoOrTokenCurrency {
  switch (account.type) {
    case "Account":
      return account.currency;
    case "TokenAccount":
      return account.token;
  }
}
