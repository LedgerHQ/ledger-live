import type {
  AccountInfo,
  AssetInfo,
  BalanceOptions,
  BlockInfo,
  Stake,
  TxData,
} from "@ledgerhq/coin-module-framework/api/types";
import type { GetAddressResult } from "../derivation";
import type { CryptoCurrency, TokenCurrency } from "../types";
import type {
  Account,
  AccountReadiness,
  Operation as LiveOperation,
  OperationType,
  SignRawOperationFnSignature,
  StakingDelegation,
  StakingResources,
  StakingUnbonding,
} from "@ledgerhq/types-live";
import type BigNumber from "bignumber.js";

export type OptimisticOperationDescriptor = {
  /** The operation type this mode produces. Absent defers to the generic mode mapping. */
  type?: OperationType;
  /**
   * The native value the operation records. Absent keeps the transaction amount — pass
   * `new BigNumber(0)` for a mode that only locks or releases the account's own funds, and the
   * chain-computed figure for a payout the transaction carries no amount for.
   */
  value?: BigNumber;
  /**
   * Family-owned `Operation.extra` keys for the pending row. Framework-reserved keys are dropped and
   * the framework's own applied last, so this cannot shadow them — the same contract a family bag
   * arriving from a sync goes through. The drop is unconditional while only `ledgerOpType`,
   * `blockTime` and `index` are written back, so a reserved key sent here (`memo`, `stake`, …) is
   * lost rather than merged. Needed by any family whose operation renderers read `extra`:
   * without it the pending row shows the type-level default until the next sync replaces it.
   */
  extra?: Record<string, unknown>;
};

/** @see BridgeApi.buildAccountShape — anything but a field of `Account`. */
export type FamilyAccountShape = Record<string, unknown> & Partial<Record<keyof Account, never>>;

export type ChainSpecificRules = {
  getAccountShape: (address: string) => void;
  getTransactionStatus: {
    throwIfPendingOperation?: boolean;
  };
};

export type AddressLookup = {
  /**
   * The addresses the device key `derived.publicKey` controls, in the order to offer them.
   *
   * `[]` ends the scan. If the wallet can create the account, return a placeholder instead: it
   * comes back unused and is offered as the new account.
   */
  getAddresses: (derived: GetAddressResult) => Promise<string[]>;
  /** Lets `receive()` verify the device offline. */
  keyControlsAccount: (publicKey: string, account: Account) => boolean;
};

export type BridgeApi = {
  getChainSpecificRules?: ChainSpecificRules;
  getTokenFromAsset?: (asset: AssetInfo) => Promise<TokenCurrency | undefined>;
  getAssetFromToken?: (token: TokenCurrency, owner: string) => AssetInfo | undefined;
  computeIntentType?: (transaction: Record<string, unknown>) => string;
  /**
   * Maps the family's own transaction fields onto the intent's `data` (the coin module's `TxData`);
   * the generic layer never inspects the result. Absent leaves `data` to the coin module's own
   * `craftTransactionData`; present, it replaces that call for every mode — plain sends included.
   */
  buildIntentData?: (transaction: Record<string, unknown>) => TxData;
  /**
   * Reinterprets a *generic* mode for one family, so the framework doesn't branch on it. `mode` is a
   * `GENERIC_TRANSACTION_MODE` value — family-specific modes stay out of that union by design.
   * Returning `undefined` keeps generic behaviour.
   *
   * Exists so the pending row's type matches the type the subsequent sync produces, rather than
   * relabelling itself once the sync resolves the chain's real type.
   *
   * Scoped to `signOperation`. `signRawOperation` builds its optimistic row from a pre-crafted blob
   * that carries no mode, so there is nothing for this hook to reinterpret there.
   */
  describeOptimisticOperation?: (
    mode: string,
    account: Account,
    transaction: Record<string, unknown>,
  ) => OptimisticOperationDescriptor | undefined;
  /**
   * Extra facts this family's device app needs alongside the unsigned payload — passed straight
   * through as the third argument to `signer.signTransaction`, never interpreted by the framework.
   *
   * Spread over the framework's own device options, so a family can override `recipientDomain` — its
   * device app is the authority on what that app needs. `derivationMode` is pinned after it though:
   * tezos selects its signing curve from that option (`families/tezos/signer.ts`), and a device signs
   * the wrong curve without complaining.
   */
  getDeviceSignOptions?: (
    transaction: Record<string, unknown>,
    account: Account,
  ) => Record<string, unknown> | undefined;
  /**
   * Rewrites the crafted unsigned payload once the device has signed, for a family whose device
   * options let it sign something other than what was crafted — Solana refreshes the blockhash after
   * the review, so the user's time on the device never expires it. The result is what gets combined
   * with the signature. `options` is the very object `getDeviceSignOptions` returned for this
   * signature, not a copy, so a family can keep per-signature state keyed on it.
   */
  applyDeviceSignResult?: (
    unsigned: string,
    options: Record<string, unknown> | undefined,
  ) => string;
  /** Replaces the generic raw signing (craft, sign, combine) with the family's own. */
  signRawOperation?: SignRawOperationFnSignature<Account>;
  /**
   * Family-owned account fields with no generic equivalent — `stakingResources`, `stakingPositions`,
   * whatever the family names — passed through without the framework inspecting them, hence the index
   * signature. No field of `Account` may appear: pinning the ones the account shape sets is not
   * enough, because `jsHelpers` merges `{ ...account, …derived, ...shape }` and re-pins only
   * `operations` and `pendingOperations`, so a field the shape leaves unset — `freshAddress`,
   * `currency`, `derivationMode` — would reach the persisted account straight from here. `keyof
   * Account` rather than a list of names so a field added upstream is covered the day it lands;
   * anything a later `postSync` fills is unprotected.
   *
   * `accountInfo` is the coin module's own `getAccountInfo` output (ADR-045), `undefined` when the
   * module does not implement it. This hook is the *mapper*: the framework performs the standard
   * call, and the family decides which of its own account fields that metadata feeds, so nothing
   * chain-shaped reaches the generic account. A family whose account fields need more than
   * `getAccountInfo` exposes fetches the remainder here.
   *
   * A rejection fails the sync, leaving the last good account in place for the next poll to retry —
   * the framework cannot know whether these fields are load-bearing for the family. Return
   * `undefined` (catching inside the hook) for a contribution the account is correct without. That
   * only covers what this hook does itself: the `getAccountInfo` call feeding it is awaited first, so
   * a rejection there fails the sync without ever reaching the hook.
   */
  buildAccountShape?: (
    address: string,
    accountInfo?: AccountInfo,
  ) => Promise<FamilyAccountShape | undefined> | FamilyAccountShape | undefined;
  /**
   * Family-specific token sub-account fields, keyed by the token's `contractAddress`, or by its `id`
   * where one contract address has several tokens (an XRPL issuer). The `id` key wins.
   */
  buildTokenAccountShapes?: (
    address: string,
  ) => Promise<Record<string, FamilyAccountShape>> | Record<string, FamilyAccountShape>;
  refreshOperations?: (operations: LiveOperation[]) => Promise<LiveOperation[]>;
  adaptOperations?: (
    address: string,
    operations: LiveOperation[],
    blockInfo: BlockInfo,
  ) => LiveOperation[];
  validateTransaction?: (signature: string) => Promise<{ error: Error | undefined }>;
  /**
   * When true, `signOperation` forwards the last estimation's `FeeEstimation.parameters` (carried on
   * `GenericTransaction.feeParameters`) into the `customFees.parameters` bag it hands
   * `craftTransaction` — the way `getTransactionStatus` already does for `validateIntent`.
   *
   * Opt-in per family rather than always-on: that bag reaches `craftTransaction` on every send, so a
   * family whose crafting reads a key its own estimation also emits would change behaviour with no
   * type error. Needed where a chain field is a *ceiling* rather than a fee, which
   * `FeeEstimation.value` cannot supply — `value` is the net fee, and pinning TRON's TRC-20
   * `fee_limit` to it reverts OUT_OF_ENERGY once the sender's energy covers the transfer
   * (LIVE-36865).
   */
  forwardsFeeParametersToCraft?: boolean;
  /**
   * When true, a rejected `estimateFees` does not reject `prepareTransaction`: the transaction comes
   * back with its fees cleared and `getTransactionStatus` runs, so `validateIntent` reports the cause
   * as a field error (an amount above the balance shows `NotEnoughBalance`, not a raw banner).
   * `estimateMaxSpendable` returns 0 instead of rejecting.
   *
   * Opt-in per family: it is only safe where `validateIntent` re-diagnoses every input its
   * `estimateFees` refuses. A family whose `validateIntent` trusts the fee it receives would pass a
   * 0 or stale fee as valid.
   */
  validatesRefusedEstimation?: boolean;
  /**
   * Whether the chain surfaces staking data through `getBalance`
   */
  stakingSupported?: boolean;
  /**
   * Whether the chain keeps the account's next sequence number (`getNextSequence`) on the
   * synced `account.sequence`
   */
  accountSequenceSupported?: boolean;
  /**
   * When true, the chain consumes per-stake positions via
   * `account.stakingPositions` (raw `Stake[]` from `getBalance`) instead of
   * the EVM-style `stakingResources` aggregate. Used by chains where each
   * stake position must be preserved individually (e.g., Tezos Paris upgrade
   * distinguishes delegation vs staking vs unstaking via uid prefix).
   */
  usesStakingPositions?: boolean;
  /**
   * When true, the account balance and locked amount sum all native `getBalance` entries (Tezos,
   * Solana, NEAR). The entries are disjoint parts of the account, so each unit of funds sits in exactly
   * one of them; their order and what each carries (stake metadata, `locked`) is the family's.
   * Opt-in: EVM's stakes are extra and carry no `locked`, so summing them would inflate the balance.
   */
  partitionsNativeBalance?: boolean;
  /**
   * The native funds a staking position holds in the account, when that is not its `amount` plus its
   * `lockedReserve`. Used to carve the position out of the native balance when the family
   * partitions it (see `partitionsNativeBalance`).
   */
  getHeldNativeAmount?: (position: StakingDelegation | StakingUnbonding) => BigNumber;
  /**
   * The amount of a stake counted as delegated (or unbonding) in `account.stakingResources`.
   * Defaults to `stake.amount`. For a family whose `amount` includes the pending rewards, which
   * `pendingRewards` reports apart, return `stake.amountDeposited` to count them once.
   */
  getDelegatedAmount?: (stake: Stake) => bigint;
  balanceOptions?: BalanceOptions;
  /**
   * When true, a sync that does not start from scratch reads the history only when the spendable
   * balance changed, is zero, an operation is pending, or a previous read left a
   * `account.historyRecheck`. Otherwise `getBalance` alone tells the account has not moved.
   * Only for a family whose balance has a single native asset: a balance holding another asset
   * falls back to the regular sync. The module's `getBalance` must accept `knownValidatorIds` and
   * `listValidators` (both hints): the sync reads once without listing the validators, and again
   * with the listing when the spendable balance changed or is zero, or the last history read failed.
   */
  syncsHistoryOnStateChange?: boolean;
  /**
   * The validators the account is known to hold positions with, for a family that also keeps them
   * outside `account.stakingPositions` (for instance from another sync). Defaults to the delegates of
   * the stored staking positions. Read only with `syncsHistoryOnStateChange`.
   */
  getKnownValidatorIds?: (account: Account) => string[];
  /**
   * The validator a synced operation called to open or fund a position, whatever its type. Defaults
   * to the first recipient of a `STAKE` or `DELEGATE` operation. Read only with
   * `syncsHistoryOnStateChange`: such a validator, when the positions lack it, is read on the next sync.
   */
  getStakingCallValidatorId?: (operation: LiveOperation) => string | undefined;
  /**
   * False for an operation the indexer returned before it recorded the transaction's outcome (so its
   * fee and status are not final). The range is read again, for up to an hour, until none is left.
   * Read only with `syncsHistoryOnStateChange`.
   */
  isOperationSettled?: (operation: LiveOperation) => boolean;
  /**
   * True for a new operation that may have moved funds into a pool the sync cannot name from it (a
   * call relayed by another account): the next sync lists the pools once. Read only with
   * `syncsHistoryOnStateChange`.
   */
  needsValidatorListing?: (operation: LiveOperation) => boolean;
  /**
   * True when a rise of the spendable balance, with no new operation to explain it, is the refund
   * of the account's own recent transactions (a chain that refunds unused gas in a later block). The
   * sync then takes the new state as explained instead of reading the history again for an hour,
   * and lists no pools for it. Read only with `syncsHistoryOnStateChange`.
   */
  isGasRefund?: (
    increase: bigint,
    operations: readonly LiveOperation[],
    address: string,
    now: number,
  ) => boolean;
  /**
   * Optional hook called after operations are merged, allowing a chain bridge to
   * enrich the staking resources built from `getBalance` data (e.g. by fetching
   * redelegations from a REST API or reconstructing them from on-chain tx history
   * when the standard API does not surface them).
   *
   * @param currency - The crypto currency of the account being synced.
   * @param address - The account address.
   * @param operations - The full merged operation list.
   * @param stakingResources - The current staking resources to enrich.
   * @returns The enriched staking resources, or the same object unchanged when no enrichment is needed.
   */
  enrichStakingResources?: (
    currency: CryptoCurrency,
    address: string,
    operations: LiveOperation[],
    stakingResources: StakingResources,
  ) => Promise<StakingResources>;
  /**
   * Optional hook returning the account's generic readiness projection, written to
   * `account.readiness` during sync. Omit for chains with no readiness concept — the
   * field is then left undefined (consumers treat undefined as ready/unknown).
   *
   * @param currency - The crypto currency of the account being synced.
   * @param address - The account address.
   * @returns The readiness of the account (ready flag + optional reason).
   */
  getAccountReadiness?: (currency: CryptoCurrency, address: string) => Promise<AccountReadiness>;
  /**
   * Readiness that is the same for every address of the currency, such as a region restriction, so
   * it can be read before any account exists. Omit for chains with no such check.
   */
  getCurrencyRegionReadiness?: (currency: CryptoCurrency) => Promise<AccountReadiness>;
  /**
   * When true and `getAccountReadiness` resolves `{ ready: false, reason: "geoRestricted" }`, the
   * sync of an account that has stored data skips the balance and history reads and keeps that
   * stored data. Any other outcome (ready, rejection, other reason) leaves the sync unchanged.
   */
  skipsReadsWhenRestricted?: boolean;
  /**
   * For chains whose address is handed out by the network, not derived from the path (ADR-055).
   * When present, scan asks it for the addresses a device key controls, and `receive()` verifies the
   * device through `keyControlsAccount`.
   */
  addressLookup?: AddressLookup;
  /**
   * Defaults to `false` on the generic coin framework bridge, whose account shape already returns
   * the merged, bounded list: merging again would put back the operations the bound dropped. Set
   * `true` only for a family whose shape returns new operations alone, at the cost of that bound.
   */
  shouldMergeOps?: boolean;
  /**
   * Added to `syncHash`: an account stored under another hash resyncs from scratch, replacing its
   * operations. For a bridge whose operation ids differ from those another bridge stored.
   */
  syncVersion?: string;
  /**
   * When true, `getBalance` lists every token the address can have a sub-account for, without any
   * scan of its history (Solana lists every associated token account, a zero balance included). A
   * change of the currency's token list then resyncs from scratch only when one of those tokens
   * becomes newly listed (or no longer blacklisted): that is the only case where the stored
   * history misses the operations a sub-account needs. Otherwise the sync resumes from its
   * watermark, as the from-scratch walk would rebuild the same sub-accounts at a far higher cost.
   * Ignored when the family declares `balanceOptions`, whose scan depends on the sync hash.
   */
  balanceListsEveryToken?: boolean;
  /**
   * When true, a stored token missing from `getBalance` is no longer held: its sub-account goes at
   * this sync. Left unset, a missing token is kept at 0 with its history.
   */
  dropsMissingTokens?: boolean;
  /**
   * When true, sync matches a token on its exact (`assetOwner`, `assetReference`) pair: on XRPL
   * `USD` and `usd` are two currencies, and so are `USD` from two issuers. Left unset, references
   * match in any case, as Stacks needs.
   */
  exactAssetMatch?: boolean;
  /**
   * When true, a transaction with no native operation whose token operation is an `OPT_IN`,
   * `OPT_OUT` or `OPT_EDIT` gets a parent row of that type, worth the fee the account paid and sent
   * to the token's `assetOwner`. Left
   * unset, its parent row is `FEES`, or `NONE` when the account paid no fee.
   */
  tokenOptParentRow?: boolean;
  /**
   * When true, the coin module names the payer of every fee its account paid (ADR-016): a native
   * operation's value leaves out a fee whose `feesPayer` is another account or is unset, as on a
   * zkSync paymaster transaction. Left unset, the value holds the fee whoever paid it, and a family
   * such as Hedera takes a sponsored fee out in its own `adaptOperations`.
   */
  excludesFeesPaidByOthers?: boolean;
  /**
   * For a family whose legacy bridge keyed account ids on the public key rather than the address.
   * When true, a synced account keeps the `xpubOrAddress` already in its id, and a scanned one is
   * keyed on the device's public key, so moving to the generic bridge never re-keys an account.
   */
  accountIdFromPublicKey?: boolean;
};
