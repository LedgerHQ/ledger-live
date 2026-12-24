import {
  decodeAccountId,
  encodeAccountId,
  getSyncHash,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import {
  GetAccountShape,
  mergeOps,
  mergeOpsKeepingOlder,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { getDerivationScheme } from "@ledgerhq/ledger-wallet-framework/derivation";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { log } from "@ledgerhq/logs";
import BigNumber from "bignumber.js";
import chunk from "lodash/chunk";
import groupBy from "lodash/groupBy";
import { A4Client } from "./a4/client/index";
import { deriveA4AccountId } from "./a4/client/accountId";
import { fetchA4Operations } from "./a4/client/operations";
import { ensureA4Registered } from "./a4/client/registration";
import { toA4Network, resolveA4BaseUrl } from "./a4/client/utils";
import { toA4HttpError } from "./a4/client/errors";
import { resolveA4ChainConfig } from "./a4/config";
import { logA4 } from "./a4/log";
import { resolveOperationHistoryBound } from "./operationHistoryBound";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import { getBridgeApi } from "./bridge";
import { getAccountRawAssignHooks } from "./accountRawAssign";
import {
  adaptCoreOperationToLiveOperation,
  cleanedOperation,
  extractBalance,
  type FeesPayerRule,
  isFeePaidByAccount,
  isIncomingCoreOp,
  isNftCoreOp,
  isSameAddress,
  optionalNumeric,
  sumBalance,
  toAccountPoolRows,
  withDistinctOperationIds,
} from "./utils";
import {
  buildSubOperationIndex,
  type SubOperationIndex,
} from "@ledgerhq/ledger-wallet-framework/serialization";
import { boundByTransaction } from "./boundByTransaction";
import { buildSubAccounts, mergeSubAccounts } from "./buildSubAccounts";
import { paginateOperations } from "./paginateOperations";
import { buildTokenFeeOperations, type TokenFeeOperation } from "./tokenFeeOperations";
import type {
  AssetInfo,
  Balance,
  BalanceOptions,
  Operation,
  Stake,
} from "@ledgerhq/coin-module-framework/api/types";
import type { OperationCommon } from "./types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type {
  Account,
  AccountIdParams,
  AccountReadiness,
  HistoryRecheck,
  OperationType,
  StakingDelegation,
  StakingDelegationStatus,
  StakingPositionDetails,
  StakingResources,
  StakingUnbonding,
  TokenAccount,
  AnyAccountId,
  OperationId,
  TokenCurrencyId,
} from "@ledgerhq/types-live";
import { UnexpectedGetBalanceError } from "@ledgerhq/coin-module-framework/errors";
import { CurrencyRegionRestrictedError } from "../../errors";
import { isRegionRestrictedFailure } from "./regionRestriction";
import { isListedAccountModuleCurrency } from "./account-module/config";
import { storedModuleDataOf } from "./account-module/host";
import { toCoreOperation, toLiveOperation } from "./account-module/operations";
import { moduleOperationIdOf, withSourceType } from "./account-module/legacyHistory";
import { accountUUIDOf } from "./account-module/lock";
import { readAccountModule } from "./account-module/read";

function isInternalLiveOp(operation: OperationCommon): boolean {
  return !!operation.extra?.internal;
}

function hasStake(balance: Balance): balance is Balance & { stake: Stake } {
  return balance.stake !== undefined;
}

function hasActiveStake(balance: Balance): balance is Balance & {
  stake: Stake & { state: "active" | "activating" };
} {
  return balance.stake !== undefined && ["active", "activating"].includes(balance.stake.state);
}

function hasDeactivatingStake(balance: Balance): balance is Balance & {
  stake: Stake;
} {
  const state = balance.stake?.state;
  // `inactive` would otherwise fall through both lists and vanish from `stakingResources`.
  return state === "deactivating" || state === "withdrawable" || state === "inactive";
}

function delegatedAmountForStakingResources(
  b: Balance,
  getDelegatedAmount?: (stake: Stake) => bigint,
): bigint {
  if (!b.stake) return 0n;
  return getDelegatedAmount?.(b.stake) ?? b.stake.amount;
}

function deriveDelegationStatus(
  stakeState: Stake["state"],
  detailStatus: unknown,
): StakingDelegationStatus {
  if (stakeState === "activating") return "activating";
  if (detailStatus === "unbonding" || detailStatus === "unbonded") return detailStatus;
  return "bonded";
}

function stakingPositionDetails(stake: Stake): StakingPositionDetails {
  const details = stake.details ?? {};
  const activeAmount = optionalNumeric(details.activeAmount);
  const inactiveAmount = optionalNumeric(details.inactiveAmount);
  const withdrawableAmount = optionalNumeric(details.withdrawableAmount);
  const lockedReserve = optionalNumeric(details.lockedReserve);

  // `!== undefined`, not truthiness: a zero amount is meaningful.
  return {
    ...(stake.uid ? { positionId: stake.uid } : {}),
    ...(activeAmount !== undefined ? { activeAmount } : {}),
    ...(inactiveAmount !== undefined ? { inactiveAmount } : {}),
    ...(withdrawableAmount !== undefined ? { withdrawableAmount } : {}),
    ...(lockedReserve !== undefined ? { lockedReserve } : {}),
    ...(typeof details.canStake === "boolean" ? { canStake: details.canStake } : {}),
    ...(typeof details.canWithdraw === "boolean" ? { canWithdraw: details.canWithdraw } : {}),
  };
}

/**
 * On-Account shape for `stakingPositions`: framework `Stake` with `bigint`
 * amounts converted to `BigNumber`, matching the convention used elsewhere on
 * the Account (`balance`, `spendableBalance`, `stakingResources.*`).
 */
type StakingPositionOnAccount = Omit<Stake, "amount" | "amountDeposited" | "amountRewarded"> & {
  amount: BigNumber;
  amountDeposited?: BigNumber;
  amountRewarded?: BigNumber;
};

function toStakingPositionOnAccount(stake: Stake): StakingPositionOnAccount {
  const { amount, amountDeposited, amountRewarded, ...rest } = stake;
  return {
    ...rest,
    amount: new BigNumber(amount.toString()),
    ...(amountDeposited !== undefined && {
      amountDeposited: new BigNumber(amountDeposited.toString()),
    }),
    ...(amountRewarded !== undefined && {
      amountRewarded: new BigNumber(amountRewarded.toString()),
    }),
  };
}

/** True when the op is a main-account (native) op, not a token/sub-account op */
/**
 * How long a state change that the history does not explain keeps being rechecked. An indexer that
 * lags behind the node shows the operation within minutes; past this window the change is taken as
 * one with no operation (a relayed transaction, a reward) and the sync stops reading for it.
 */
const HISTORY_RECHECK_WINDOW_MS = 60 * 60 * 1000;

/** The liquid native rows once one of them is tagged with a pool, none otherwise. */
function poolRowsOf(balances: Balance[]): Balance[] {
  const liquidNativeRows = balances.filter(b => b.asset.type === "native" && !b.stake);
  return liquidNativeRows.some(b => b.pool !== undefined || b.private !== undefined)
    ? liquidNativeRows
    : [];
}

function nativeBalanceOf(balances: Balance[], partitionsNativeBalance: boolean | undefined) {
  if (poolRowsOf(balances).length > 0) {
    return sumBalance(
      balances.filter(b => !b.stake || partitionsNativeBalance),
      "native",
    );
  }
  return partitionsNativeBalance
    ? sumBalance(balances, "native")
    : extractBalance(balances, "native");
}

function spendableOf(balances: Balance[], partitionsNativeBalance: boolean | undefined): bigint {
  const native = nativeBalanceOf(balances, partitionsNativeBalance);
  return (native?.value ?? 0n) - (native?.locked ?? 0n);
}

/** The balance the open window was opened on, if this read sees the same one. */
function carriedMark(
  mark: HistoryRecheck | undefined,
  spendable: string,
  balance: string | undefined,
): HistoryRecheck | undefined {
  const sameBalance =
    mark?.since !== undefined && mark.spendableBalance === spendable && mark.balance === balance;
  return sameBalance ? mark : undefined;
}

function failedHistoryRecheck(
  mark: HistoryRecheck | undefined,
  carried: HistoryRecheck | undefined,
  { now, spendableChanged, seenOn }: { now: number; spendableChanged: boolean; seenOn: object },
): HistoryRecheck {
  // A failed read on a changed balance opens the window, so an empty retry keeps reading while
  // the indexer catches up; a window already open keeps its start.
  const since = carried?.since ?? (spendableChanged ? now : undefined);
  return {
    reason: "failed",
    ...(since !== undefined && { since, ...seenOn }),
    // An outcome still missing keeps its first sighting: failures do not extend its hour.
    ...(mark?.unsettledSince !== undefined && { unsettledSince: mark.unsettledSince }),
    // The first failure of the run: past the window the failure is raised, not kept.
    failedSince: mark?.reason === "failed" ? (mark.failedSince ?? now) : now,
    // A failed confirmation still owes its range: the retry reads it from the same height.
    ...(mark?.minHeight !== undefined && { minHeight: mark.minHeight }),
  };
}

function unexplainedHistoryRecheck(
  mark: HistoryRecheck | undefined,
  carried: HistoryRecheck | undefined,
  { now, spendableChanged, seenOn }: { now: number; spendableChanged: boolean; seenOn: object },
): HistoryRecheck | undefined {
  // A confirmation read ends the mark, unless the balance moved again before it.
  if (mark?.reason === "confirm" && !spendableChanged) return undefined;
  if (!spendableChanged && !carried) return undefined;
  const since = carried?.since ?? now;
  // A window that ends with nothing found may hide a transaction that funded a pool the listing has
  // not seen: the pools are listed once more.
  if (now - since >= HISTORY_RECHECK_WINDOW_MS) return { reason: "pools", listing: true };
  return {
    reason: "unexplained",
    since,
    ...seenOn,
    // A confirmation's range still owed: the rechecks read from the same height.
    ...(mark?.minHeight !== undefined && { minHeight: mark.minHeight }),
  };
}

/**
 * The mark after a rise that is the gas refund of the account's own recent transactions. A window
 * still open for an earlier, unexplained change stays open, on the new balance: the refund explains
 * its own rise, not the one the window waits for. A failed read keeps the window it interrupted, so a
 * `failed` mark with a start carries it too.
 */
function refundHistoryRecheck(
  mark: HistoryRecheck | undefined,
  now: number,
  seenOn: object,
): HistoryRecheck | undefined {
  const since =
    mark?.reason === "unexplained" || mark?.reason === "failed" ? mark.since : undefined;
  if (since === undefined) return undefined;
  // A window that ends here still owes its last pool listing, which this sync skipped.
  if (now - since >= HISTORY_RECHECK_WINDOW_MS) return { reason: "pools", listing: true };
  return {
    reason: "unexplained",
    since,
    ...seenOn,
    ...(mark?.minHeight !== undefined && { minHeight: mark.minHeight }),
  };
}

/**
 * The history read the next sync owes, for a family that syncs its history on a state change.
 * `unseen` is true when this read returned an operation that is not stored yet.
 */
function baseHistoryRecheck({
  mark,
  now,
  walkFailed,
  syncFromScratch,
  readOperations,
  unseen,
  unsettled,
  unsettledUnseen,
  spendableChanged,
  refunded,
  spendable,
  balance,
  readFromHeight,
  newValidatorIds,
}: {
  mark: HistoryRecheck | undefined;
  now: number;
  walkFailed: boolean;
  syncFromScratch: boolean;
  readOperations: boolean;
  unseen: boolean;
  /** This read returned an operation whose outcome the indexer had not recorded. */
  unsettled: boolean;
  /** One of those operations was not stored yet: it gets a full window of its own. */
  unsettledUnseen: boolean;
  spendableChanged: boolean;
  /** The change is the gas refund of the account's own recent transactions: nothing to read. */
  refunded: boolean;
  spendable: string;
  /** The total, when the spendable balance is zero: a change of it counts as a state change. */
  balance: string | undefined;
  /** The height this read started from; the confirmation reads the same range again. */
  readFromHeight: number;
  /** Validators named by new staking operations that the positions lack. */
  newValidatorIds: string[];
}): HistoryRecheck | undefined {
  const carried = carriedMark(mark, spendable, balance);
  const seenOn = { spendableBalance: spendable, ...(balance !== undefined && { balance }) };
  if (walkFailed) return failedHistoryRecheck(mark, carried, { now, spendableChanged, seenOn });
  // An outcome still missing is read again, from the same range, for up to the window. An operation
  // newly without one starts a fresh window, shared with those already waiting.
  let unsettledSince: number | undefined;
  if (unsettled) unsettledSince = unsettledUnseen ? now : (mark?.unsettledSince ?? now);
  const settling = unsettledSince !== undefined && now - unsettledSince < HISTORY_RECHECK_WINDOW_MS;
  const confirm = (): HistoryRecheck => ({
    reason: "confirm",
    minHeight: readFromHeight,
    ...(settling && { unsettledSince }),
    ...(newValidatorIds.length > 0 && { validatorIds: newValidatorIds }),
  });
  if (syncFromScratch) return readOperations ? confirm() : undefined;
  if (unseen || settling) return confirm();
  if (spendableChanged && refunded) return refundHistoryRecheck(mark, now, seenOn);
  return unexplainedHistoryRecheck(mark, carried, { now, spendableChanged, seenOn });
}

/**
 * {@link baseHistoryRecheck}, plus the validators this sync named or tried and found no position in:
 * the staking call may have been indexed before its receipt ran, so they are read again on the node
 * for one hour from the first try, before being dropped. A listing owed (a relayed call, an expired
 * window) rides along.
 */
function nextHistoryRecheck(
  args: Parameters<typeof baseHistoryRecheck>[0] & {
    unresolvedValidatorIds: string[];
    listing: boolean;
  },
): HistoryRecheck | undefined {
  const { unresolvedValidatorIds, listing, mark, now } = args;
  let next = baseHistoryRecheck(args);
  const carriedSince = mark?.validatorsSince;
  const stillWithin = (carriedSince ?? now) + HISTORY_RECHECK_WINDOW_MS > now;
  const retried = stillWithin ? unresolvedValidatorIds : [];
  const validatorIds = [...new Set([...(next?.validatorIds ?? []), ...retried])];
  // A validator newly named starts a fresh window, shared with those already waiting.
  const keepsWindow = retried.length > 0 && validatorIds.every(id => retried.includes(id));
  if (validatorIds.length > 0) {
    next = {
      ...(next ?? { reason: "pools" }),
      validatorIds,
      validatorsSince: keepsWindow ? (carriedSince ?? now) : now,
    };
  }
  if (listing) next = { ...(next ?? { reason: "pools" }), listing: true };
  return next;
}

/**
 * The stored rows, less those of a transaction read again under other ids. A state-driven sync reads
 * a transaction again until its outcome is indexed: listed first with no deposit, a transfer is a
 * `FEES` row, then an `OUT` once settled, and the id carries the type. The rows read again replace
 * every stored row of that transaction (a self-send keeps its two, since both are read again).
 */
function withoutRereadTransactions<T extends { id: string; hash: string }>(
  stored: T[],
  read: readonly { id: OperationId; hash: string }[],
  stateDriven: boolean,
): T[] {
  if (!stateDriven || read.length === 0) return stored;
  const readIds = new Set(read.map(({ id }) => id));
  const readHashes = new Set(read.map(({ hash }) => hash));
  return stored.filter(({ id, hash }) => !readHashes.has(hash) || readIds.has(id));
}

function isNativeLiveOp(operation: OperationCommon): boolean {
  const assetReference = operation.extra?.assetReference;
  const assetOwner = operation.extra?.assetOwner;
  const hasAssetReference = typeof assetReference === "string" && assetReference.length > 0;
  const hasAssetOwner = typeof assetOwner === "string" && assetOwner.length > 0;

  // Native ops are those that do not have a non-empty asset reference/owner
  return !(hasAssetReference || hasAssetOwner);
}

/**
 * Parent recipients for token-only ops: use the token contract (assetReference), not the token transfer recipient.
 */
function getTokenContract(op: OperationCommon): string | undefined {
  const ref = op.extra?.assetReference;
  return typeof ref === "string" && ref.length > 0 ? ref : undefined;
}

/** Get the fee payer for this tx from the op (from API/extra). */
function getFeePayer(op: OperationCommon): string | undefined {
  const fp = op.extra?.feePayer;
  return typeof fp === "string" && fp.length > 0 ? fp : undefined;
}

/** True when the transaction of the op paid its fee in another asset than the native coin. */
function hasNonNativeFee(op: OperationCommon): boolean {
  return op.extra?.feeAsset !== undefined;
}

/**
 * True when the native op is outbound with value equal to fee (fees-only). A send whose fee another
 * account paid holds its amount alone, which can equal the fee. A fee paid in another asset is no
 * native fee: its value and `fee` are both 0.
 */
function isFeesOnlyNativeOp(
  op: OperationCommon,
  feesPayerRule: FeesPayerRule | undefined,
): boolean {
  return (
    op.type === "OUT" &&
    op.value !== null &&
    op.fee != null &&
    op.value.eq(op.fee) &&
    !hasNonNativeFee(op) &&
    isFeePaidByAccount(getFeePayer(op), feesPayerRule)
  );
}

/** The account module's FEES row of a token send names no recipient. */
function isRecipientlessFeesOp(op: OperationCommon): boolean {
  return op.type === "FEES" && (op.recipients ?? []).length === 0;
}

/**
 * True when the native op only carries a fee paid in another asset: the FEES operation of the fee
 * token holds that fee, so the native op moves nothing.
 */
function isNonNativeFeeCarrier(op: OperationCommon): boolean {
  return (
    hasNonNativeFee(op) && (op.type === "OUT" || op.type === "FEES") && op.value?.isZero() === true
  );
}

/** Emit one parent op per native op: FEES when fees-only, otherwise passthrough. */
function parentOpsFromNativeOps(
  nativeOps: OperationCommon[],
  accountId: AnyAccountId,
  subOperations: OperationCommon[],
  internalOperations: OperationCommon[],
  feesPayerRule: FeesPayerRule | undefined,
  feeRecipients: string[],
): OperationCommon[] {
  const out: OperationCommon[] = [];
  for (const nativeOp of nativeOps) {
    // Native outgoing operation with value 0 (only fees) => output as single FEES op
    if (isFeesOnlyNativeOp(nativeOp, feesPayerRule)) {
      out.push(
        cleanedOperation({
          id: encodeOperationId(accountId, nativeOp.hash, "FEES"),
          hash: nativeOp.hash,
          accountId,
          type: "FEES",
          value: nativeOp.fee,
          fee: nativeOp.fee,
          blockHash: nativeOp.blockHash,
          blockHeight: nativeOp.blockHeight,
          senders: nativeOp.senders,
          recipients: nativeOp.recipients,
          date: nativeOp.date,
          transactionSequenceNumber: nativeOp.transactionSequenceNumber,
          hasFailed: nativeOp.hasFailed,
          extra: withSourceType(nativeOp.extra, nativeOp.type, "FEES"),
          subOperations,
          internalOperations,
        }),
      );
    } else if (isNonNativeFeeCarrier(nativeOp)) {
      out.push(
        cleanedOperation({
          ...nativeOp,
          id: encodeOperationId(accountId, nativeOp.hash, "NONE"),
          type: "NONE",
          extra: withSourceType(nativeOp.extra, nativeOp.type, "NONE"),
          subOperations,
          internalOperations,
        }),
      );
    }
    // Otherwise, don't transform the operation
    else {
      out.push(
        cleanedOperation({
          ...nativeOp,
          ...(feeRecipients.length > 0 && isRecipientlessFeesOp(nativeOp)
            ? { recipients: feeRecipients }
            : {}),
          subOperations,
          internalOperations,
        }),
      );
    }
  }
  return out;
}

const TOKEN_OPT_TYPES = new Set<OperationType>(["OPT_IN", "OPT_OUT", "OPT_EDIT"]);

function getParentRecipients(referenceOp: OperationCommon, keepsOptType: boolean): string[] {
  // An opt row's counterparty is the token issuer: its asset code is no address
  const issuer = referenceOp.extra?.assetOwner;
  if (keepsOptType && typeof issuer === "string" && issuer.length > 0) return [issuer];

  // In the case of smart contract interaction, the contract must be the recipient of the parent operation => this
  // is why we need to extract this information from the operation details.
  const contract = getTokenContract(referenceOp);
  return contract === undefined ? (referenceOp.recipients ?? []) : [contract];
}

/** One synthetic FEES or NONE parent when the tx has no native ops (e.g. token-only). */
function syntheticParentForTokenOnlyTx(
  referenceOp: OperationCommon,
  accountId: AnyAccountId,
  address: string,
  subOperations: OperationCommon[],
  internalOperations: OperationCommon[],
  tokenOptParentRow: boolean,
): OperationCommon {
  // Parent op is FEES only when the account actually paid a fee; NONE otherwise. A zero fee (e.g. a
  // token send whose energy/bandwidth is fully covered) is not a FEES row — it stays hidden as NONE
  // rather than surfacing an empty "0 fee" parent. An undefined fee is treated as paid, preserving the
  // prior behaviour for ops synced without a fee value.
  const feePayer = getFeePayer(referenceOp);
  const isFeePayer = feePayer !== undefined && isSameAddress(address, feePayer);
  const paysFee = isFeePayer && !referenceOp.fee?.isZero();
  const keepsOptType = tokenOptParentRow && TOKEN_OPT_TYPES.has(referenceOp.type);
  const feeType = paysFee ? "FEES" : "NONE";
  const parentType = keepsOptType ? referenceOp.type : feeType;
  const parentValue = paysFee ? referenceOp.fee : new BigNumber(0);
  const parentRecipients = getParentRecipients(referenceOp, keepsOptType);
  const parentSenders = referenceOp.senders ?? [];
  return cleanedOperation({
    id: encodeOperationId(accountId, referenceOp.hash, parentType),
    hash: referenceOp.hash,
    accountId,
    type: parentType,
    value: parentValue,
    fee: referenceOp.fee,
    blockHash: referenceOp.blockHash,
    blockHeight: referenceOp.blockHeight,
    senders: parentSenders,
    recipients: parentRecipients,
    date: referenceOp.date,
    transactionSequenceNumber: referenceOp.transactionSequenceNumber,
    hasFailed: referenceOp.hasFailed,
    extra: withSourceType(referenceOp.extra, referenceOp.type, parentType),
    subOperations,
    internalOperations,
  });
}

/** Parent op(s) for a tx that has non-internal ops (native and/or token). */
function parentOpsForTxWithNonInternalOperations(
  hash: string,
  transactionOps: OperationCommon[],
  internalOperations: OperationCommon[],
  subOperationIndex: SubOperationIndex,
  accountId: AnyAccountId,
  address: string,
  tokenOptParentRow: boolean,
  feesPayerRule: FeesPayerRule | undefined,
  namesFeeRecipients: boolean,
): OperationCommon[] {
  const nativeOps = transactionOps.filter(isNativeLiveOp);
  // subOperationIndex holds types-live Operation[]; we use OperationCommon in this bridge
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- framework type vs bridge type
  const subOperations = (subOperationIndex.get(hash) ?? []) as OperationCommon[];

  // If transaction has native ops, use them as parents
  if (nativeOps.length > 0) {
    const tokenOp = namesFeeRecipients ? transactionOps.find(op => !isNativeLiveOp(op)) : undefined;
    return parentOpsFromNativeOps(
      nativeOps,
      accountId,
      subOperations,
      internalOperations,
      feesPayerRule,
      tokenOp ? getParentRecipients(tokenOp, false) : [],
    );
  }

  // If transaction has no native ops, create a synthetic parent
  const firstOp = transactionOps[0];
  return [
    syntheticParentForTokenOnlyTx(
      firstOp,
      accountId,
      address,
      subOperations,
      internalOperations,
      tokenOptParentRow,
    ),
  ];
}

/**
 * Synthetic NONE parent for a tx that has only internal ops (e.g. contract transfer from B to C).
 * This case happens when an address A calls a smart contract, that performs a transfer from B to C,
 * seen from B or C's perspective. The parent operation is of type NONE, with A as the sender
 * (empty if unknown) and the contract as the recipient. Internal ops are attached to the NONE parent,
 * not emitted as additional top-level operations.
 */
function parentOpsForTxWithOnlyInternalOperations(
  hash: string,
  internalOperations: OperationCommon[],
  subOperationIndex: SubOperationIndex,
  accountId: AnyAccountId,
): OperationCommon[] {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- framework type vs bridge type
  const subOperations = (subOperationIndex.get(hash) ?? []) as OperationCommon[];
  const firstInternal = internalOperations[0];
  if (!firstInternal) return [];

  const feePayer = getFeePayer(firstInternal);
  return [
    cleanedOperation({
      id: encodeOperationId(accountId, hash, "NONE"),
      hash,
      accountId,
      type: "NONE",
      value: new BigNumber(0),
      fee: firstInternal.fee,
      blockHash: firstInternal.blockHash,
      blockHeight: firstInternal.blockHeight,
      senders: feePayer ? [feePayer] : [],
      recipients: firstInternal.senders,
      date: firstInternal.date,
      transactionSequenceNumber: firstInternal.transactionSequenceNumber,
      hasFailed: firstInternal.hasFailed,
      extra: withSourceType(firstInternal.extra, firstInternal.type, "NONE"),
      subOperations,
      internalOperations,
    }),
  ];
}

/**
 * Emit parent operations per tx hash: one top-level operation per transaction for normal transactions,
 * two for self-sends (IN + OUT). Internal-only transactions produce a single NONE parent with internal
 * ops attached, not emitted as additional top-level operations.
 */
function buildParentOperations(
  // Built once for all transactions rather than once per hash — the group-once pattern below
  // already applies to the other side of this join (transactions grouped by hash); this applies it
  // to the sub-account side.
  subOperationIndex: SubOperationIndex,
  newNonInternalOperations: OperationCommon[],
  newInternalOperations: OperationCommon[],
  accountId: AnyAccountId,
  address: string,
  tokenOptParentRow: boolean,
  feesPayerRule: FeesPayerRule | undefined,
  namesFeeRecipients: boolean,
): OperationCommon[] {
  const nonInternalByHash = groupBy(newNonInternalOperations, "hash");
  const internalByHash = groupBy(newInternalOperations, "hash");

  const result: OperationCommon[] = [];

  // Inspect non-internal ops first to create parent ops
  for (const [hash, transactionOps] of Object.entries(nonInternalByHash)) {
    const internalOperations = internalByHash[hash] ?? [];
    result.push(
      ...parentOpsForTxWithNonInternalOperations(
        hash,
        transactionOps,
        internalOperations,
        subOperationIndex,
        accountId,
        address,
        tokenOptParentRow,
        feesPayerRule,
        namesFeeRecipients,
      ),
    );
  }

  // If transaction only has internal ops, we must create a synthetic parent op as well
  for (const [hash, internalOperations] of Object.entries(internalByHash)) {
    if (hash in nonInternalByHash) continue;
    result.push(
      ...parentOpsForTxWithOnlyInternalOperations(
        hash,
        internalOperations,
        subOperationIndex,
        accountId,
      ),
    );
  }

  return result;
}

const TOKEN_LOOKUP_BATCH_SIZE = 50;

// Default: the lower-cased reference alone, as a chain's balance response and its own derivations
// can disagree on casing. With `exactAssetMatch`: the exact (owner, reference) pair.
function assetKey(asset: AssetInfo, exactAssetMatch?: boolean): string | undefined {
  if (!("assetReference" in asset) || !asset.assetReference) return undefined;
  return exactAssetMatch
    ? JSON.stringify([asset.assetOwner, asset.assetReference])
    : asset.assetReference.toLowerCase();
}

/**
 * The assets of walked token transfers that have no entry in `balances`, as the family would list
 * them in `knownAssets`. Only a token the family resolves and the user has not blacklisted
 * qualifies: `buildSubAccounts` drops any other one regardless, and an unlisted (spam) transfer
 * would otherwise cost a balance read on every sync it appears in.
 *
 * A lookup that fails is not an unlisted token, and is left to fail the sync: swallowed, the
 * token would be skipped while this sync still advances the watermark past its transfer, and no
 * later sync would look for it again. Failed, the sync is retried from the same watermark.
 */
async function resolveUnbalancedTokenAssets(
  operations: OperationCommon[],
  balances: Balance[],
  {
    getTokenFromAsset,
    getAssetFromToken,
    exactAssetMatch,
  }: Pick<BridgeApi, "getTokenFromAsset" | "getAssetFromToken" | "exactAssetMatch">,
  address: string,
  blacklistedTokenIds: TokenCurrencyId[],
): Promise<AssetInfo[]> {
  if (!getTokenFromAsset || !getAssetFromToken) return [];

  const balanced = new Set(balances.map(b => assetKey(b.asset, exactAssetMatch)));
  const unbalanced = new Map<string | undefined, AssetInfo>();
  for (const op of operations) {
    // `"token"` when the precise type is unknown, as when building a transaction intent.
    const asset: AssetInfo = {
      type: "token",
      assetReference: String(op.extra.assetReference),
      assetOwner: String(op.extra.assetOwner),
    };
    const key = assetKey(asset, exactAssetMatch);
    if (!balanced.has(key) && !unbalanced.has(key)) unbalanced.set(key, asset);
  }

  const resolve = async (asset: AssetInfo) => {
    const token = await getTokenFromAsset(asset);
    return token && !blacklistedTokenIds.includes(token.id)
      ? getAssetFromToken(token, address)
      : undefined;
  };
  // In batches: a walk of a spam-heavy address can carry thousands of distinct unlisted
  // references, each a crypto-assets store lookup.
  const assets: (AssetInfo | undefined)[] = [];
  for (const batch of chunk([...unbalanced.values()], TOKEN_LOOKUP_BATCH_SIZE)) {
    assets.push(...(await Promise.all(batch.map(resolve))));
  }
  return assets.filter((asset): asset is AssetInfo => asset !== undefined);
}

/**
 * Balances for the fee tokens the balance read did not return, so that their sub-account holds the
 * FEES operation: 0 for a family whose balance lists every token it holds (an account can spend a
 * token down to 0 with the fee). Without that guarantee nothing tells the balance, and the FEES
 * operation is dropped, as any operation of a token with no balance.
 */
function feeTokenBalances(
  tokenFeeOperations: TokenFeeOperation[],
  balances: Balance[],
  {
    balanceListsEveryToken,
    exactAssetMatch,
  }: Pick<BridgeApi, "balanceListsEveryToken" | "exactAssetMatch">,
): Balance[] {
  const balanced = new Set(balances.map(b => assetKey(b.asset, exactAssetMatch)));
  const missing = new Map<string | undefined, AssetInfo>();
  for (const { asset } of tokenFeeOperations) {
    const key = assetKey(asset, exactAssetMatch);
    if (!balanced.has(key)) missing.set(key, asset);
  }
  if (missing.size === 0) return [];
  if (balanceListsEveryToken !== true) {
    log("generic-coin-framework", "fee token has no balance, dropping its FEES operations", {
      assets: [...missing.values()],
    });
    return [];
  }
  return [...missing.values()].map(asset => ({ value: 0n, asset }));
}

function keepPendingAndSwapHistory(
  rebuilt: TokenAccount[],
  stored: TokenAccount[],
): TokenAccount[] {
  if (stored.length === 0) return rebuilt;

  const storedByTokenId = new Map(stored.map(sa => [String(sa.token.id), sa]));
  return rebuilt.map(sa => {
    const match = storedByTokenId.get(String(sa.token.id));
    return match
      ? { ...sa, pendingOperations: match.pendingOperations, swapHistory: match.swapHistory }
      : sa;
  });
}

/**
 * Points each parent at the token rows `subOperationIndex` holds for its hash -- what restoring the
 * account computes from its stored sub-accounts. A parent whose links already match is returned
 * as-is, so an unchanged history allocates nothing.
 */
function relinkSubOperations(
  operations: OperationCommon[],
  subOperationIndex: SubOperationIndex,
): OperationCommon[] {
  return operations.map(op => {
    const linked = subOperationIndex.get(op.hash) ?? [];
    const current = op.subOperations ?? [];
    // By reference, not id: `mergeOps` keeps an unchanged token row's object and replaces a row it
    // updated under the same id, so an id match alone would leave the parent holding the old row.
    const unchanged =
      current.length === linked.length && current.every((sub, i) => sub === linked[i]);
    return unchanged ? op : { ...op, subOperations: linked };
  });
}

// A4 being intentionally off for a chain is a per-chain steady-state config fact, not a per-sync
// event: logged once per chain per process, same reasoning as loggedReadDecisions below.
const loggedRegisterOffChains = new Set<string>();

async function registerWithA4(currencyId: string, address: string): Promise<void> {
  const a4Network = toA4Network(currencyId);
  if (a4Network === null) {
    return;
  }

  const { register, environment } = resolveA4ChainConfig(a4Network);
  if (!register) {
    if (!loggedRegisterOffChains.has(a4Network)) {
      loggedRegisterOffChains.add(a4Network);
      logA4({
        level: "info",
        message: "A4 registration is off for this chain",
        decision: "register_off_intentional",
        chain: a4Network,
      });
    }
    return;
  }

  try {
    const a4AccountId = deriveA4AccountId(address);
    const url = resolveA4BaseUrl(environment);
    const client = new A4Client(url, a4Network);
    await ensureA4Registered(client, a4AccountId, [address], a4Network);
  } catch (e) {
    logA4({
      level: "error",
      message: `A4 registration setup failed unexpectedly: ${e instanceof Error ? e.message : String(e)}`,
      decision: "register_setup_error",
      chain: a4Network,
      error: e,
    });
  }
}

// Read-vs-delegate is a per-chain steady-state fact, not a per-sync event: logging it every sync
// (syncs run frequently) would violate the "not spammy for common paths" requirement, so it's
// logged once per chain per process instead.
const loggedReadDecisions = new Set<string>();

function logReadDecisionOnce(chain: string, decision: string, message: string): void {
  const key = `${chain}:${decision}`;
  if (loggedReadDecisions.has(key)) {
    return;
  }
  loggedReadDecisions.add(key);
  logA4({ level: "info", message, decision, chain });
}

/**
 * The `xpubOrAddress` (and any `customData`) of a family keyed on the public key
 * (`BridgeApi.accountIdFromPublicKey`). The stored id wins over the live public key, so a sync never
 * re-keys an account, including one a legacy bridge once keyed on its address. Only a scan, which
 * has no stored id, uses the key.
 */
export function publicKeyAccountIdBasis(
  initialAccount: Account | undefined,
  publicKey: string | undefined,
  address: string,
): Pick<AccountIdParams, "xpubOrAddress" | "customData"> {
  if (initialAccount) {
    try {
      const { xpubOrAddress, customData } = decodeAccountId(initialAccount.id);
      return { xpubOrAddress, ...(customData && { customData }) };
    } catch {
      // A malformed stored id falls through to the scan rule.
    }
  }
  return { xpubOrAddress: publicKey || address };
}

function isDecimalString(value: unknown): value is string {
  return typeof value === "string" && /^\d+$/.test(value);
}

/**
 * Whether the stored sync hash was written under the current `syncVersion`, so that a difference
 * from the current hash can only come from its token list part. The caller checks that the two
 * hashes differ.
 *
 * Relies on the format `genericGetAccountShape` writes: `<tokens>` without a `syncVersion`,
 * `<tokens>-<syncVersion>` with one. `<tokens>` is the output of `getSyncHash`, `0x` followed by hex
 * digits, which never holds a `-`. So the stored `syncVersion` is whatever follows the first `-`,
 * and a hash without `-` has none. A `syncVersion` that holds a `-` is kept whole.
 *
 * A false result makes the caller resync from scratch, so the format assumption fails safe: if a
 * token part ever held a `-`, its tail would read as a `syncVersion` that does not match, and the
 * account would resync rather than skip a needed resync. A missing hash (an account a legacy bridge
 * synced) also returns false.
 *
 * If `getSyncHash` or the `syncHash` composition in `genericGetAccountShape` changes format, update
 * this function.
 *
 * @example
 * isTokenListChangeOnly("0x1a2b", undefined) // true: no syncVersion before or now
 * isTokenListChangeOnly("0x1a2b-2", "2") // true: same syncVersion
 * isTokenListChangeOnly("0x1a2b", "2") // false: the syncVersion was added
 * isTokenListChangeOnly("0x1a2b-1", "2") // false: the syncVersion changed
 * isTokenListChangeOnly(undefined, undefined) // false: never synced by this bridge
 */
function isTokenListChangeOnly(
  storedSyncHash: string | undefined,
  syncVersion: string | undefined,
): boolean {
  if (!storedSyncHash) return false;
  const separator = storedSyncHash.indexOf("-");
  const storedSyncVersion = separator < 0 ? undefined : storedSyncHash.slice(separator + 1);
  return storedSyncVersion === syncVersion;
}

/**
 * Whether the balance holds a listed, non-blacklisted token the account has no sub-account for yet:
 * only such a token needs the history a from-scratch sync walks. A failed lookup counts as one,
 * so a CAL outage falls back to the from-scratch sync rather than to a missing sub-account.
 */
async function holdsNewlyListedToken(
  tokenBalances: Balance[],
  subAccounts: TokenAccount[],
  getTokenFromAsset: BridgeApi["getTokenFromAsset"],
  blacklistedTokenIds: string[],
): Promise<boolean> {
  if (!getTokenFromAsset || tokenBalances.length === 0) return false;
  const knownTokenIds = new Set(subAccounts.map(subAccount => subAccount.token.id));
  const blacklisted = new Set(blacklistedTokenIds);
  try {
    const tokens = await Promise.all(tokenBalances.map(b => getTokenFromAsset(b.asset)));
    return tokens.some(
      token => !!token && !blacklisted.has(token.id) && !knownTokenIds.has(token.id),
    );
  } catch {
    return true;
  }
}

export function genericGetAccountShape(network: string, kind: string): GetAccountShape {
  return async (info, syncConfig) => {
    const { address, initialAccount, currency, derivationMode, rest } = info;
    const coinModuleApi = await getCoinModuleApi(currency.id, kind);
    const context = buildContext(currency.id);
    const bridgeApi = await getBridgeApi(currency, network);
    const viaModule = isListedAccountModuleCurrency(currency);
    // These switches tune coin module reads, which the account module does itself.
    const coinSync: Partial<
      Pick<
        typeof bridgeApi,
        "balanceOptions" | "syncsHistoryOnStateChange" | "balanceListsEveryToken"
      >
    > = viaModule ? {} : bridgeApi;

    const chainSpecificValidation = bridgeApi.getChainSpecificRules;
    if (chainSpecificValidation) {
      chainSpecificValidation.getAccountShape(address);
    }
    const accountId = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: currency.id,
      derivationMode,
      ...(bridgeApi.accountIdFromPublicKey
        ? publicKeyAccountIdBasis(initialAccount, rest?.publicKey, address)
        : { xpubOrAddress: address }),
    });

    const readinessPromise: Promise<AccountReadiness | undefined> = bridgeApi.getAccountReadiness
      ? bridgeApi.getAccountReadiness(currency, address).catch(e => {
          log("generic-coin-framework", "getAccountReadiness failed, leaving readiness undefined", {
            error: e instanceof Error ? e.message : String(e),
          });
          return undefined;
        })
      : Promise.resolve(undefined);

    const hasSyncedBefore = (initialAccount?.lastSyncDate?.getTime() ?? 0) > 0;
    const hasStoredData =
      initialAccount !== undefined &&
      ((initialAccount.blockHeight ?? 0) > 0 ||
        (initialAccount.operations?.length ?? 0) > 0 ||
        hasSyncedBefore);
    if (
      bridgeApi.skipsReadsWhenRestricted === true &&
      bridgeApi.getAccountReadiness &&
      hasStoredData
    ) {
      const earlyReadiness = await readinessPromise;
      if (earlyReadiness?.ready === false && earlyReadiness.reason === "geoRestricted") {
        log("generic-coin-framework", "restricted region, keeping the stored account", {
          currencyId: currency.id,
        });
        return {
          id: accountId,
          readiness: earlyReadiness,
          balance: initialAccount.balance,
          spendableBalance: initialAccount.spendableBalance,
          operations: initialAccount.operations,
          operationsCount: initialAccount.operationsCount,
        };
      }
    }
    // `getAccountInfo` (ADR-045) is fetched only when a family declares a mapper: coin-tezos
    // implements the fetch without one, so an unconditional call would add a request to every tezos
    // sync for a result nothing reads.
    //
    // Deliberately uncaught, unlike `validatorsPromise` / `readinessPromise` below: those are the
    // framework's own optional enrichments, whereas what this hook returns is the family's contract —
    // it may be fields that family's screens require (a tron account derives `isAccountEmpty` from
    // `tronResources.bandwidth.freeLimit`, so a missing `tronResources` breaks that check and hides
    // its staking actions) or something cosmetic, and the framework cannot tell. Catching here would impose degradation on every family with no way back; a family whose
    // contribution is optional catches inside its own hook and returns undefined, which this path
    // already treats as nothing to contribute.
    const buildShape = bridgeApi.buildAccountShape;
    const chainSpecificShapePromise = buildShape
      ? Promise.resolve(coinModuleApi.getAccountInfo?.(context, address)).then(accountInfo =>
          buildShape(address, accountInfo),
        )
      : Promise.resolve(undefined);
    // Started now but only awaited in the `Promise.all` below, after `getSyncHash`. A handler
    // attached up front keeps a rejection in the meantime from surfacing as unhandled -- and covers
    // the case where `getSyncHash` itself rejects and that `Promise.all` is never reached. The
    // rejection still fails the sync through the `Promise.all`.
    chainSpecificShapePromise.catch(() => undefined);
    if (!viaModule) void registerWithA4(currency.id, address);
    const validatorsPromise = bridgeApi.stakingSupported
      ? coinModuleApi
          .getValidators(context)
          .then(page =>
            page.items.map(validator => ({
              validatorAddress: validator.address,
              name: validator.name ?? validator.address,
              commission: Number(validator.commissionRate ?? 0),
              tokens: (validator.balance ?? 0n).toString(),
              votingPower: 0,
              estimatedYearlyRewardsRate: Number(validator.apy ?? 0),
            })),
          )
          .catch(() => [])
      : Promise.resolve([]);

    const sequencePromise: Promise<number | undefined> = bridgeApi.accountSequenceSupported
      ? coinModuleApi.getNextSequence(context, address).then(Number)
      : Promise.resolve(undefined);

    // Normalize pre-coin-framework operations to the new accountId to keep UI rendering consistent
    const oldOps = ((initialAccount?.operations || []) as OperationCommon[]).map(op =>
      op.accountId === accountId
        ? op
        : { ...op, accountId, id: encodeOperationId(accountId, op.hash, op.type) },
    );
    const tokensSyncHash = await getSyncHash(currency.id, syncConfig.blacklistedTokenIds);
    // `isTokenListChangeOnly` reads this format back: keep the two in step.
    const syncHash = bridgeApi.syncVersion
      ? `${tokensSyncHash}-${bridgeApi.syncVersion}`
      : tokensSyncHash;
    // A token list change alone is settled once the balance is read, for a family whose balance
    // lists every token (see `balanceListsEveryToken`): the sync resumes from its watermark unless
    // a held token became newly listed. Any other change still resyncs from scratch.
    const tokenListChangeOnly =
      coinSync.balanceListsEveryToken === true &&
      !coinSync.balanceOptions &&
      !!initialAccount?.blockHeight &&
      initialAccount.syncHash !== syncHash &&
      isTokenListChangeOnly(initialAccount.syncHash, bridgeApi.syncVersion);
    // An account that was synced with no operation and no funds has no watermark, yet nothing to
    // resync from scratch: its history stays empty until its balance moves. A cleared cache resets
    // the last sync to the epoch and keeps the balance: it is not a sync that read an empty history.
    const storedEmptyAccount =
      coinSync.syncsHistoryOnStateChange === true &&
      !!initialAccount &&
      !initialAccount.blockHeight &&
      initialAccount.syncHash === syncHash &&
      (initialAccount.operations?.length ?? 0) === 0 &&
      initialAccount.balance?.isZero?.() === true &&
      (initialAccount.lastSyncDate?.getTime() ?? 0) > 0;
    let syncFromScratch =
      (!initialAccount?.blockHeight && !storedEmptyAccount) ||
      (initialAccount?.syncHash !== syncHash && !tokenListChangeOnly);
    // Resume position across syncs: `minHeight` alone, derived from the newest stored operation.
    // It is non-volatile by construction and already persisted, unlike a module cursor (coin-hypercore
    // documents its own as volatile). Only the cursor varies from page to page below.
    // A confirmation read covers the range of the read that found new operations again: the indexer
    // may add more at the same or a lower height after it.
    // A failed confirmation keeps that height for its retry.
    const confirmFromHeight =
      coinSync.syncsHistoryOnStateChange === true
        ? initialAccount?.historyRecheck?.minHeight
        : undefined;
    let minHeight = syncFromScratch ? 0 : (confirmFromHeight ?? (oldOps[0]?.blockHeight ?? 0) + 1);

    // No options at all unless the family declares some: coin-tron and coin-casper wrap their
    // `getBalance` in `rejectBalanceOptions`, which throws on any truthy value, `{}` included.
    // Declaring `balanceOptions` is what marks a family as accepting the parameter, and evm is
    // today the only one whose module reads these two fields. Checked before deriving `knownAssets`
    // below, not after: a family that doesn't declare `balanceOptions` never uses that list, and
    // `getAssetFromToken` is not guaranteed not to throw on every family that happens to declare
    // it (coin-tron does, for its own reasons) -- there is no reason to pay that cost or take that
    // risk for a result that would be discarded regardless.
    //
    // Assigned onto a typed object, never spread into a literal: a spread escapes
    // excess-property checking, so this would compile against a framework without the fields and
    // ship as a silent no-op.
    let balanceOptions: BalanceOptions | undefined = coinSync.balanceOptions;
    if (balanceOptions && !syncFromScratch) {
      // Assets this account already stores, so the module scans from the watermark instead of the
      // whole history and still returns a balance for a token last moved below it.
      //
      // This list is a filtered view -- the family's `includeAssets` keeps only CAL-resolvable
      // tokens -- but that filter is hashed into `syncHash`, so the day a token becomes listed the
      // hash changes, `syncFromScratch` goes true, and the next sync scans from 0 with no
      // `knownAssets`. Completeness therefore holds by induction within one hash generation.
      //
      // Guarded the same way as `vanishedTokenBalances` below: a throwing family implementation
      // must not fail the whole sync over one sub-account.
      const rawKnownAssets = ((initialAccount?.subAccounts ?? []) as TokenAccount[]).map(sub => {
        try {
          return bridgeApi.getAssetFromToken?.(sub.token, address);
        } catch {
          return undefined;
        }
      });
      const knownAssets = rawKnownAssets.filter((asset): asset is AssetInfo => asset !== undefined);

      // All or nothing: the module reads `knownAssets` as *every* asset already held, and scans
      // only from `scanAssetsMinHeight` on that assumption. One stored sub-account that failed to
      // convert would be missing from that list, and if it hasn't moved since the watermark it
      // would be missing from the scanned window too -- gone from the balance response entirely,
      // not merely stale (the vanished-token path downstream then either drops it or reports it at
      // zero). A conversion failure falls back to a full scan instead.
      if (knownAssets.length && knownAssets.length === rawKnownAssets.length) {
        const scoped: BalanceOptions = { ...balanceOptions };
        scoped.knownAssets = knownAssets;
        scoped.scanAssetsMinHeight = minHeight;
        balanceOptions = scoped;
      }
    }

    const readBalance = (options: BalanceOptions | undefined) =>
      coinModuleApi.getBalance(context, address, options).catch(async err => {
        // The config rejects when the currency has none, which is not a region restriction.
        const config = await context.config().catch(() => undefined);
        if (isRegionRestrictedFailure(err, config)) {
          throw new CurrencyRegionRestrictedError(currency.name, err);
        }
        throw new UnexpectedGetBalanceError("", err);
      });
    // Only a family that opts in reads the account state to decide whether its history moved. These
    // options never go through `bridgeApi.balanceOptions`: declaring those switches the token scan on.
    let stateDriven = coinSync.syncsHistoryOnStateChange === true;
    const storedValidatorIds =
      initialAccount && bridgeApi.getKnownValidatorIds
        ? bridgeApi.getKnownValidatorIds(initialAccount)
        : (
            (initialAccount as { stakingPositions?: { delegate?: string }[] })?.stakingPositions ??
            []
          )
            .map(position => position.delegate)
            .filter((delegate): delegate is string => !!delegate);
    // Validators a new staking operation named while the positions lacked them: read on the node,
    // since the delegation listing may not have indexed them yet. They are only candidates: a
    // contract that is no pool fails its read, and the sync then reads the stored ones alone, once.
    const candidateValidatorIds = (initialAccount?.historyRecheck?.validatorIds ?? []).filter(
      id => !storedValidatorIds.includes(id),
    );
    const knownValidatorIds = [...new Set([...storedValidatorIds, ...candidateValidatorIds])];
    // The candidates kept for this sync: all of them, unless their joint read fails; then each one
    // alone, so an unreadable contract does not drop a readable pool. Settled once per sync.
    let readableCandidates: string[] | undefined =
      candidateValidatorIds.length === 0 ? [] : undefined;
    const readKnownBalance = async (listValidators: boolean) => {
      if (readableCandidates === undefined) {
        try {
          const balances = await readBalance({ knownValidatorIds, listValidators });
          readableCandidates = candidateValidatorIds;
          return balances;
        } catch (err) {
          log("generic-coin-framework", "candidate validators unreadable, reading each alone", {
            error: err instanceof Error ? err.message : String(err),
          });
          // Each candidate alone; the order of the reads does not matter.
          const probes = await Promise.allSettled(
            candidateValidatorIds.map(candidate =>
              readBalance({
                knownValidatorIds: [...storedValidatorIds, candidate],
                listValidators: false,
              }),
            ),
          );
          const readable = candidateValidatorIds.filter(
            (_, index) => probes[index].status === "fulfilled",
          );
          readableCandidates = readable;
        }
      }
      return readBalance({
        knownValidatorIds: [...storedValidatorIds, ...readableCandidates],
        listValidators,
      });
    };
    // A stored account read again from scratch, after another bridge synced it or after a restart
    // while it held nothing, names its validators even when it has none: a failed listing then
    // reads no pool instead of failing the sync. An account discovered here keeps a strict listing.
    // A rise of the spendable balance that the family takes for the gas refund of the account's own
    // recent transactions (see `BridgeApi.isGasRefund`).
    const isRefund = (
      spendable: bigint,
      operations = initialAccount?.operations ?? [],
    ): boolean => {
      const stored = initialAccount?.spendableBalance;
      if (!bridgeApi.isGasRefund || stored === undefined) return false;
      const increase = spendable - BigInt(stored.toFixed());
      return bridgeApi.isGasRefund(increase, operations, address, Date.now());
    };
    const storedOps = initialAccount?.operations?.length ?? 0;
    const recoversStoredAccount =
      syncFromScratch &&
      ((!initialAccount?.syncHash && storedOps > 0) ||
        (!!initialAccount?.syncHash &&
          storedOps === 0 &&
          initialAccount.balance?.isZero?.() === true));
    // A full read still names the stored validators: a listing that succeeds without one of them
    // (it lags, say) must not erase a held position, after a cleared cache included.
    const fullReadOptions = (): BalanceOptions | undefined => {
      if (!stateDriven || (storedValidatorIds.length === 0 && !recoversStoredAccount)) {
        return balanceOptions;
      }
      const options: BalanceOptions = { ...balanceOptions };
      options.knownValidatorIds = storedValidatorIds;
      options.listValidators = true;
      return options;
    };
    // Resolved once per sync, keyed on `currency.id` (not the coin-framework `network` family
    // key) so a remote payload written in the same per-currency key space as every other config
    // in this framework actually matches. A bound always resolves -- the shipped default is a
    // measured safety ceiling, not `undefined` -- and a remote payload can only lower it, never
    // raise or disable it. The walk bound below protects sync-time memory and traffic; the store
    // bound applied after `mergeOps` (parent and per-sub-account) protects persistence and
    // stability across syncs -- bounding only the walk would still let the stored history grow
    // sync after sync, since `minHeight` resumes from the newest stored operation and `mergeOps`
    // appends.
    const { maxOperations, pageSize } = resolveOperationHistoryBound(currency.id, network);
    const moduleReadPromise = viaModule
      ? readAccountModule({
          accountUUID: accountUUIDOf(
            initialAccount ?? {
              id: accountId,
              derivationMode,
              index: info.index,
              xpub: rest?.publicKey || address,
              currency,
              freshAddress: address,
            },
          ),
          currency,
          kind,
          bridgeApi,
          descriptor: {
            network: currency.id,
            index: info.index,
            key: address,
            derivationPath: info.derivationPath,
          },
          stored:
            syncFromScratch || !initialAccount
              ? undefined
              : storedModuleDataOf(initialAccount, address),
          maxOperations,
        })
      : undefined;
    const readCoinModuleBalance = () =>
      stateDriven && !syncFromScratch ? readKnownBalance(false) : readBalance(fullReadOptions());
    const balancePromise = moduleReadPromise
      ? moduleReadPromise.then(read => read.balances)
      : readCoinModuleBalance();

    const [blockInfo, firstBalanceRes, validators, readiness, chainSpecificShape, sequence] =
      await Promise.all([
        coinModuleApi.lastBlock(context),
        balancePromise,
        validatorsPromise,
        readinessPromise,
        chainSpecificShapePromise,
        sequencePromise,
      ]);

    let balanceRes = firstBalanceRes;
    let mayHaveChanged = true;
    // The first read was made without listing the validators and with no asset options: a sync that
    // turns out to need either reads the balance again the regular way.
    const firstReadWasStateDriven = stateDriven && !syncFromScratch;
    if (stateDriven && firstBalanceRes.some(b => b.asset.type !== "native")) {
      // The state of a single native asset does not tell what a token did.
      stateDriven = false;
      if (firstReadWasStateDriven) balanceRes = await readBalance(balanceOptions);
    } else if (stateDriven && !syncFromScratch) {
      const firstNative = nativeBalanceOf(firstBalanceRes, bridgeApi.partitionsNativeBalance);
      const firstSpendable = spendableOf(firstBalanceRes, bridgeApi.partitionsNativeBalance);
      if (storedEmptyAccount && (firstNative?.value ?? 0n) !== 0n) {
        // Funds with no stored operation: a cleared cache, whose history must be read in full.
        syncFromScratch = true;
        minHeight = 0;
        balanceRes = await readBalance(fullReadOptions());
      } else {
        // A zero spendable balance hides changes below the floor, so the total tells then. A
        // stored account with no balance to compare against is read, as it was before.
        const storedBalance = initialAccount?.balance?.toFixed();
        const totalMayHaveMoved =
          firstSpendable === 0n && (firstNative?.value ?? 0n).toString() !== storedBalance;
        // A new position moves the spendable balance. A failed read may have come with a failed
        // listing, and a listing may be owed. A confirmation or recheck read lists nothing else:
        // the sync that saw the change already did.
        // While the account's own operation is pending, its fee and the gas refunds that follow
        // it in later blocks move the balance at each sync: they name no new position. A staking
        // call it makes names its pool through the history, read on the node as a candidate, and
        // a call that needs the listing marks it.
        const ownOperationPending = (initialAccount?.pendingOperations?.length ?? 0) > 0;
        // Once that operation is read, its gas refund lands in a later block: the balance rises
        // with nothing new to read, and names no position either.
        const refunded = isRefund(firstSpendable);
        const listsValidators =
          (!ownOperationPending &&
            !refunded &&
            (firstSpendable.toString() !== initialAccount?.spendableBalance?.toFixed() ||
              totalMayHaveMoved)) ||
          initialAccount?.historyRecheck?.reason === "failed" ||
          initialAccount?.historyRecheck?.listing === true;
        // A mark that only carries pools to look at reads no history.
        const owesHistory =
          initialAccount?.historyRecheck !== undefined &&
          initialAccount.historyRecheck.reason !== "pools";
        mayHaveChanged =
          firstSpendable.toString() !== initialAccount?.spendableBalance?.toFixed() ||
          totalMayHaveMoved ||
          initialAccount?.historyRecheck?.reason === "failed" ||
          (initialAccount?.pendingOperations?.length ?? 0) > 0 ||
          owesHistory;
        if (listsValidators) {
          balanceRes = await readKnownBalance(true);
        }
      }
    }
    if (tokenListChangeOnly) {
      const resync = await holdsNewlyListedToken(
        balanceRes.filter(b => b.asset.type !== "native"),
        initialAccount?.subAccounts ?? [],
        bridgeApi.getTokenFromAsset,
        syncConfig.blacklistedTokenIds ?? [],
      );
      if (resync) {
        syncFromScratch = true;
        minHeight = 0;
        if (firstReadWasStateDriven) balanceRes = await readBalance(fullReadOptions());
      }
      log("generic-coin-framework", "token list changed", {
        currency: currency.id,
        syncFromScratch: resync,
      });
    }

    // Pool rows partition the liquid native balance; stake rows stay apart from them. Once one
    // row is tagged, an untagged public row is part of the partition too.
    const poolRows = poolRowsOf(balanceRes);
    // Stake rows count in the balance only when the family partitions it.
    const stakeRows = bridgeApi.partitionsNativeBalance
      ? balanceRes.filter(b => b.asset.type === "native" && b.stake)
      : [];
    const nativeAsset = nativeBalanceOf(balanceRes, bridgeApi.partitionsNativeBalance);
    const freshTokenAssetsBalances = balanceRes.filter(b => b.asset.type !== "native");

    // A token account fully swept to zero can disappear entirely from the balance response
    // (some chains' balance-listing endpoints only return non-zero holdings) rather than being
    // reported with a 0 value. `buildSubAccounts` below only ever processes tokens present in
    // this list, so without this, a previously-tracked token that vanished from a fresh balance
    // read would never be re-processed -- silently freezing its subAccount's balance and
    // operations at their pre-sweep state forever instead of ever reflecting the sweep.
    const getAssetFromToken = bridgeApi.getAssetFromToken;
    // Keyed by `assetKey`, lower-cased by default: a chain's balance-listing response and its own
    // `getAssetFromToken` derivation aren't guaranteed to agree on reference casing (observed on
    // Stacks -- the balance response lowercases addresses, `getAssetFromToken` returns the
    // contract address verbatim/uppercase), so a case-sensitive comparison here would misclassify
    // a still-held, non-zero token as vanished and inject a spurious zero-value duplicate for it.
    const freshAssetKeys = new Set(
      freshTokenAssetsBalances
        .map(b => assetKey(b.asset, bridgeApi.exactAssetMatch))
        .filter((key): key is string => !!key),
    );
    // Not gated on "fresh list non-empty": a wallet whose only token gets fully swept legitimately
    // reports an empty token list on the next balance read (some chains, e.g. Stacks, omit
    // zero-balance entries entirely), and that sweep must still zero the sub-account. Gating this
    // on list-non-emptiness (to defend against a hypothetical degraded 200 with a truncated token
    // list) breaks exactly that real case -- reproduced by the coin-tester's "Send max CTT"
    // scenario, which never converges because the lone token's balance is never seen as "gone".
    // A family's balance hook throwing/degrading already rejects the `Promise.all` above and
    // aborts the whole sync, rather than silently reaching this point with a partial result.
    const vanishedTokenBalances: Balance[] =
      getAssetFromToken && !bridgeApi.dropsMissingTokens
        ? (initialAccount?.subAccounts ?? []).flatMap(subAccount => {
            // A throwing family implementation must not fail the whole sync over one sub-account.
            let asset: ReturnType<typeof getAssetFromToken>;
            try {
              asset = getAssetFromToken(subAccount.token, address);
            } catch {
              return [];
            }
            if (!asset) return [];
            const key = assetKey(asset, bridgeApi.exactAssetMatch);
            if (!key || freshAssetKeys.has(key)) return [];
            return [{ value: 0n, asset }];
          })
        : [];
    const allTokenAssetsBalances = [...freshTokenAssetsBalances, ...vanishedTokenBalances];

    const usesStakingPositions = bridgeApi.usesStakingPositions === true;

    const nativeBalance = nativeAsset?.value ?? 0n;
    const nativeLocked = nativeAsset?.locked ?? 0n;
    const spendableBalance = nativeBalance - nativeLocked;

    let stakingResources: StakingResources | undefined;
    let stakingPositions: StakingPositionOnAccount[] = [];
    let delegationsCount = 0;
    let unbondingsCount = 0;
    if (usesStakingPositions) {
      // Per-stake positions preserved so the UI can group by uid prefix
      // (delegation-* / stake-* / unstaking-* / finalizable-*). `bigint` framework
      // amounts are converted to `BigNumber` to match the Account-side convention
      // (balance, spendableBalance, stakingResources also use BigNumber).
      stakingPositions = balanceRes.filter(hasStake).map(b => toStakingPositionOnAccount(b.stake));
    } else {
      const activeStakes = balanceRes.filter(hasActiveStake);
      const deactivatingStakes = balanceRes.filter(hasDeactivatingStake);

      const delegatedBalance = activeStakes.reduce(
        (acc, b) => acc + delegatedAmountForStakingResources(b, bridgeApi.getDelegatedAmount),
        0n,
      );
      const unbondingBalance = deactivatingStakes.reduce(
        (acc, b) => acc + delegatedAmountForStakingResources(b, bridgeApi.getDelegatedAmount),
        0n,
      );
      const pendingRewardsBalance = activeStakes.reduce(
        (acc, b) => acc + (b.stake.amountRewarded ?? 0n),
        0n,
      );

      const delegations: StakingDelegation[] = activeStakes.map(b => {
        const delegated: bigint = delegatedAmountForStakingResources(
          b,
          bridgeApi.getDelegatedAmount,
        );
        const rewarded: bigint = b.stake.amountRewarded ?? 0n;
        const validatorId = b.stake.details?.validatorId;
        const validatorName = b.stake.details?.validatorName;
        const sharesRaw = b.stake.details?.shares;
        const detailStatus = b.stake.details?.status;
        return {
          ...stakingPositionDetails(b.stake),
          validatorAddress: b.stake.delegate ?? "",
          amount: new BigNumber(delegated.toString()),
          pendingRewards: new BigNumber(rewarded.toString()),
          status: deriveDelegationStatus(b.stake.state, detailStatus),
          ...(typeof validatorId === "string" ? { validatorId } : {}),
          ...(typeof validatorName === "string" ? { validatorName } : {}),
          // The account module keeps details as JSON, so a bigint comes back as a decimal string.
          ...(typeof sharesRaw === "bigint" || (viaModule && isDecimalString(sharesRaw))
            ? { shares: new BigNumber(sharesRaw.toString()) }
            : {}),
        };
      });
      const unbondings: StakingUnbonding[] = deactivatingStakes.map(b => {
        const delegated: bigint = delegatedAmountForStakingResources(
          b,
          bridgeApi.getDelegatedAmount,
        );
        const validatorId = b.stake.details?.validatorId;
        const validatorName = b.stake.details?.validatorName;
        const withdrawId = b.stake.details?.withdrawId;

        return {
          ...stakingPositionDetails(b.stake),
          validatorAddress: b.stake.delegate ?? "",
          amount: new BigNumber(delegated.toString()),
          completionDate: b.stake.stateUpdatedAt ?? new Date(),
          // `inactive` also covers an idle stake, so trust `actions` rather than the state.
          status:
            b.stake.state === "withdrawable" || b.stake.actions?.includes("withdraw")
              ? "withdrawable"
              : "deactivating",
          ...(typeof validatorId === "string" ? { validatorId } : {}),
          ...(typeof validatorName === "string" ? { validatorName } : {}),
          ...(typeof withdrawId === "number" ? { withdrawId } : {}),
        };
      });
      stakingResources = {
        delegations,
        redelegations: [],
        unbondings,
        delegatedBalance: new BigNumber(delegatedBalance.toString()),
        pendingRewardsBalance: new BigNumber(pendingRewardsBalance.toString()),
        unbondingBalance: new BigNumber(unbondingBalance.toString()),
        ...(validators.length > 0 ? { validators } : {}),
      };
      delegationsCount = delegations.length;
      unbondingsCount = unbondings.length;
    }

    const a4Network = toA4Network(currency.id);
    const a4ChainConfig = a4Network ? resolveA4ChainConfig(a4Network) : null;

    const feesPayerRule: FeesPayerRule | undefined = bridgeApi.excludesFeesPaidByOthers
      ? { accountAddress: address }
      : undefined;

    // Incoming transactions the walk read as failed: a row stored before their outcome was known
    // showed them as received, and is removed below.
    const failedIncomingHashes = new Set<string>();
    // delegateNewOps is lazy: getAccountRawAssignHooks is only awaited when the coin-module path is taken
    const delegateNewOps = async (): Promise<{
      operations: OperationCommon[];
      bounded: boolean;
    }> => {
      // NFT and failed-incoming rows are dropped per page, before the walk counts them -- as the A4
      // adapter does. Counted raw, a bounded prefix made only of such rows retained nothing: a first
      // sync then kept `blockHeight: 0` and walked the same prefix again on every sync. An emptied
      // page is followed like any other; a long run of them trips the empty-page budget.
      const isUsable = (op: Operation) => {
        if (isNftCoreOp(op)) return false;
        if (!isIncomingCoreOp(op) || !op.tx.failed) return true;
        // Only a state-driven sync reads a stored range again.
        if (stateDriven) failedIncomingHashes.add(op.tx.hash);
        return false;
      };
      const { items: coreOps, bounded } = await paginateOperations(
        cursor =>
          coinModuleApi
            .listOperations(context, address, {
              minHeight,
              cursor,
              order: "desc",
              // Sent only to a family whose `limit` support is established, and independently of
              // `maxOperations`. Those are two different gates. `limit` bounds what one page costs
              // (crash safety) while `maxOperations` bounds what is retained (a product decision), so
              // coupling them would put crash safety behind a product call -- measured on the address
              // from the out-of-memory report, a page size of 100 holds the sync flat whatever the
              // retention bound, and sending no `limit` puts the Ledger-explorer arm back on its
              // exhaustive path and reproduces the crash.
              //
              // But support is a real gate: the contract requires a module to *raise* when sent a
              // `limit` it does not support, so sending one blindly fails the sync of every such
              // family. Omitting the key entirely, rather than passing `undefined`, keeps the option
              // absent for them -- which is their behaviour today.
              ...(pageSize !== undefined ? { limit: pageSize } : {}),
            })
            .then(page => ({ ...page, items: page.items.filter(isUsable) })),
        maxOperations,
        op => op.tx.block?.height,
        op => op.tx.date?.getTime(),
      );
      // Same hooks the persist/restore path uses, so the family bag on a freshly-synced operation
      // ends up in the shape a restored one has — the family's `fromOperationExtraRaw` is the
      // single definition of it. Loaded per sync rather than per operation; the registry caches the import.
      const { fromOperationExtraRaw: reviveFamilyExtra } = await getAccountRawAssignHooks(network);
      const operations = coreOps.map(op =>
        adaptCoreOperationToLiveOperation(accountId, op, reviveFamilyExtra, feesPayerRule),
      ) as OperationCommon[];
      return { operations, bounded };
    };

    let newOps: OperationCommon[];
    // True when this round's walk (A4 or delegate, whichever served it) stopped on the bound
    // before finding out whether it reached back to `minHeight`. Merging its result with the
    // older stored parent operations or sub-accounts would then leave a hole between the two --
    // the same failure the block-cut inside `paginateOperations` exists to avoid one level down --
    // so a bounded round is treated the same way a from-scratch sync already is: nothing older is
    // carried over, only what this round actually saw.
    let newOpsBounded = false;

    // With the history left alone, the stored operations stand: an empty walk, as far as the merge
    // below is concerned. A failed walk of an account that is not from scratch does the same, so one
    // indexer error leaves the stored operations and the balance in place, and the next sync reads again.
    const skipsWalk = stateDriven && !syncFromScratch && !mayHaveChanged;
    // An account another bridge synced last has no sync hash but keeps that bridge's operations:
    // its first sync here is from scratch, and a failed read keeps those operations until a read
    // passes, as for any other sync.
    const replacesStoredHistory = syncFromScratch && !initialAccount?.syncHash && oldOps.length > 0;
    // A stored account that held nothing and still holds nothing has an empty history to keep: its
    // sync is from scratch after every restart, since the last sync date is not saved.
    const staysEmpty =
      syncFromScratch &&
      oldOps.length === 0 &&
      initialAccount?.balance?.isZero?.() === true &&
      balanceRes.every(b => b.value === 0n);
    const toleratesWalkFailure =
      stateDriven && (!syncFromScratch || replacesStoredHistory || staysEmpty);
    let walkFailed = false;
    const readNewOps = async (): ReturnType<typeof delegateNewOps> => {
      if (!toleratesWalkFailure) return delegateNewOps();
      try {
        return await delegateNewOps();
      } catch (e) {
        // A failure that has lasted past the window is shown, not hidden: the stored operations and
        // marks stay as they are, so the next sync reads again.
        const failedSince = initialAccount?.historyRecheck?.failedSince;
        if (failedSince !== undefined && Date.now() - failedSince >= HISTORY_RECHECK_WINDOW_MS) {
          throw e;
        }
        walkFailed = true;
        log("generic-coin-framework", "history read failed, keeping the stored operations", {
          currency: currency.id,
          error: e instanceof Error ? e.message : String(e),
        });
        return { operations: [], bounded: false };
      }
    };

    const moduleRead = moduleReadPromise && (await moduleReadPromise);
    if (moduleRead) {
      const { fromOperationExtraRaw: reviveFamilyExtra } = await getAccountRawAssignHooks(network);
      newOps = moduleRead.operations
        .filter(op => {
          const coreOp = toCoreOperation(op);
          return !isNftCoreOp(coreOp) && !(isIncomingCoreOp(coreOp) && coreOp.tx.failed);
        })
        .map(op => toLiveOperation(accountId, op, address, reviveFamilyExtra)) as OperationCommon[];
    } else if (skipsWalk) {
      newOps = [];
    } else if (a4Network && a4ChainConfig?.read) {
      try {
        const url = resolveA4BaseUrl(a4ChainConfig.environment);
        const a4Client = new A4Client(url, a4Network);
        const a4AccountId = deriveA4AccountId(address);
        // NFT and failed-incoming filtering is handled inside adaptA4OperationToLiveOperation (returns [])
        const a4Result = await fetchA4Operations(a4Client, a4AccountId, {
          liveAccountId: accountId,
          address,
          chain: a4Network,
          minHeight,
          maxDcRoamRetries: a4ChainConfig.maxDcRoamRetries,
          // Both bounds the delegate gets: the walk bound, without which a large A4-backed
          // account materialises its whole history before the store bound runs, and the page
          // size, without which a single response can do the same on its own.
          maxOperations,
          pageSize,
          loadEventContext: async () => {
            const { fromOperationExtraRaw: reviveFamilyExtra } =
              await getAccountRawAssignHooks(network);
            return { chain: a4Network, reviveFamilyExtra, feesPayerRule };
          },
        });
        newOps = a4Result.operations as OperationCommon[];
        newOpsBounded = a4Result.bounded;
        logReadDecisionOnce(a4Network, "read_served_by_a4", "A4 is serving reads for this chain");
      } catch (e) {
        const status = toA4HttpError(e).status;
        // The fallback is deliberate even for a malformed A4 history: the delegate rewalks from
        // the coin module, so what gets persisted is a complete history from another source, not
        // a fragment. What it must not do is read as a network blip -- an A4 walk that stalls its
        // cursor is a defect in A4, and the log has to say so or nobody goes looking.
        const integrity = e instanceof Error && e.name === "PaginationIntegrityError";
        const errorMessage = e instanceof Error ? e.message : String(e);
        logA4({
          level: "warn",
          message: integrity
            ? `A4 returned a malformed history, falling back to delegate: ${errorMessage}`
            : `A4 read failed, falling back to delegate: ${errorMessage}`,
          decision: integrity ? "read_failover_integrity" : "read_failover_to_delegate",
          chain: a4Network,
          status,
          error: e,
        });
        ({ operations: newOps, bounded: newOpsBounded } = await readNewOps());
      }
    } else {
      if (a4Network) {
        logReadDecisionOnce(
          a4Network,
          "read_off_intentional",
          "A4 read is off for this chain, delegate is used",
        );
      }
      ({ operations: newOps, bounded: newOpsBounded } = await readNewOps());
    }

    if (bridgeApi.adaptOperations) {
      newOps = bridgeApi.adaptOperations(address, newOps, blockInfo) as OperationCommon[];
    }

    // A bounded round is treated the same way a from-scratch sync already is for both merges
    // below: `newOpsBounded` means the walk stopped before finding out whether it reached back to
    // `minHeight`, so nothing already stored can be assumed contiguous with what it fetched. The
    // alternative -- merging anyway -- would leave a hole strictly between the old watermark and
    // wherever this round's bound cut, which is worse than a short history: nothing revisits it,
    // because the *next* watermark derives from this round's newest operation, past the hole.
    // A bounded round always carries at least one usable operation: both walks filter before the
    // bound counts, and a bounded stop never returns an empty list.
    // A failed read of a history from scratch keeps the stored one: a regular sync from here, and
    // the sync hash stays unset so the next sync starts from scratch again.
    const keptStoredHistory = syncFromScratch && walkFailed;
    if (keptStoredHistory) syncFromScratch = false;
    const discardOld = syncFromScratch || newOpsBounded || moduleRead?.full === true;

    // A fee paid in a token is charged once, by a FEES operation of that token: it joins the token
    // operations only, so it becomes a sub-operation of its transaction's parent. A module may
    // already carry that fee on a value-0 FEES operation of the token, which it replaces.
    const tokenFeeOperations = await buildTokenFeeOperations(
      newOps,
      address,
      bridgeApi,
      syncConfig.blacklistedTokenIds ?? [],
    );
    const tokenFeeHashes = new Set(tokenFeeOperations.map(({ operation }) => operation.hash));
    const isReplacedFeeCarrier = (operation: OperationCommon) =>
      tokenFeeHashes.has(operation.hash) &&
      (operation.extra?.ledgerOpType ?? operation.type) === "FEES" &&
      operation.value.isZero();
    const newAssetOperations = [
      ...newOps.filter(
        operation =>
          operation?.extra?.assetReference &&
          operation?.extra?.assetOwner &&
          !TOKEN_OPT_TYPES.has(operation.type) &&
          !isReplacedFeeCarrier(operation),
      ),
      ...tokenFeeOperations.map(({ operation }) => operation),
    ];

    const internalOperations: OperationCommon[] = [];
    const newNonInternalOperations: OperationCommon[] = [];
    for (const op of newOps) {
      if (isInternalLiveOp(op)) internalOperations.push(op);
      else newNonInternalOperations.push(op);
    }
    // A transaction can move value to the account several times (two internal transfers in).
    const newInternalOperations = withDistinctOperationIds(internalOperations);

    // The balance read ran before the walk, so it only looked for tokens up to that moment. A
    // token first received in between reaches `newAssetOperations` with no balance entry:
    // `buildSubAccounts` would not create its sub-account, and the next sync -- resuming its scan
    // past that transfer -- would not find it either. That holds after an unscoped read too: the
    // next sync scopes its scan to the sub-accounts this one stores. Such a token is added to
    // `knownAssets` and balances are read once more, with the same scan height, keeping only its
    // entry. Limited to a family that declares `balanceOptions`, the one that accepts the fields.
    const lateAssets = balanceOptions
      ? await resolveUnbalancedTokenAssets(
          newAssetOperations,
          allTokenAssetsBalances,
          bridgeApi,
          address,
          syncConfig.blacklistedTokenIds ?? [],
        )
      : [];
    const lateKeys = new Set(lateAssets.map(asset => assetKey(asset, bridgeApi.exactAssetMatch)));
    const lateTokenBalances =
      balanceOptions && lateAssets.length
        ? (
            await readBalance({
              ...balanceOptions,
              knownAssets: [...(balanceOptions.knownAssets ?? []), ...lateAssets],
            })
          ).filter(b => lateKeys.has(assetKey(b.asset, bridgeApi.exactAssetMatch)))
        : [];

    const readTokenBalances = [...allTokenAssetsBalances, ...lateTokenBalances];
    const familyShapes = await bridgeApi.buildTokenAccountShapes?.(address);
    const newSubAccounts = await buildSubAccounts({
      accountId,
      allTokenAssetsBalances: [
        ...readTokenBalances,
        ...feeTokenBalances(tokenFeeOperations, readTokenBalances, bridgeApi),
      ],
      syncConfig,
      operations: newAssetOperations,
      getTokenFromAsset: bridgeApi.getTokenFromAsset,
      familyShapes,
      exactAssetMatch: bridgeApi.exactAssetMatch,
    });
    const removedModuleIds = new Set(moduleRead?.removedIds ?? []);
    const withoutModuleRemovals = <T extends { hash: string; extra?: unknown }>(rows: T[]): T[] =>
      removedModuleIds.size === 0
        ? rows
        : rows.filter(row => {
            const id = moduleOperationIdOf(row, address);
            return id === undefined || !removedModuleIds.has(id);
          });
    // A from-scratch sync goes through the same call with nothing stored, rather than around it:
    // the bound has to apply to the sub-accounts this sync *creates* too. `paginateOperations`
    // returns the whole page that reached the bound rather than splitting a transaction, so a walk
    // bounded at N hands back up to N plus one page -- and all of that overshoot can belong to a
    // single token. Nothing stored also keeps the stale history out; only `pendingOperations` and
    // `swapHistory`, which the chain cannot give back, are then copied from the stored account.
    //
    // A bounded (but not from-scratch) round zeroes each sub-account's *operations* rather than
    // dropping the sub-account itself: an empty `oldSubAccounts` array takes `mergeSubAccounts`'s
    // early-return path, which hands back the freshly built sub-account as-is and skips the
    // carry-over of `pendingOperations`, `swapHistory`, `balanceHistoryCache` and `creationDate`
    // from the stored one -- fields `buildSubAccounts` cannot reconstruct (`swapHistory` in
    // particular is local-only, never re-derivable from chain data). Emptying `operations` alone
    // still starves `mergeOps` of the old rows that would otherwise straddle the un-walked
    // interval, while keeping every sub-account matched so that carry-over still runs. Gated on
    // `discardOld`, the same condition as the parent merge below, so both histories agree.
    const storedSubAccounts = initialAccount?.subAccounts ?? [];
    const withKeptOperations = (sa: TokenAccount): TokenAccount => {
      if (discardOld) return { ...sa, operations: [] };
      if (removedModuleIds.size === 0) return sa;
      return { ...sa, operations: withoutModuleRemovals(sa.operations) };
    };
    const mergedSubAccounts = mergeSubAccounts(
      syncFromScratch ? [] : storedSubAccounts.map(withKeptOperations),
      newSubAccounts,
      maxOperations,
    );
    const subAccounts = syncFromScratch
      ? keepPendingAndSwapHistory(mergedSubAccounts, storedSubAccounts)
      : mergedSubAccounts;

    // From the bounded sub-accounts, not `newSubAccounts`: a restored account recomputes each
    // parent's sub-operations from the stored (bounded) ones, so the synced shape has to as well.
    // Confirmed rows only: every parent built or kept here is a confirmed transaction, and a token
    // transfer that just confirmed still has its optimistic row in `pendingOperations` until
    // `postSync` prunes it -- indexing that too would attach both rows to the same parent.
    const confirmedSubOperationIndex = buildSubOperationIndex(
      subAccounts.map(sa => ({ ...sa, pendingOperations: [] })),
    );
    const newOpsWithSubs = buildParentOperations(
      confirmedSubOperationIndex,
      newNonInternalOperations,
      newInternalOperations,
      accountId,
      address,
      bridgeApi.tokenOptParentRow === true,
      feesPayerRule,
      viaModule,
    );
    // Try to refresh known pending and broadcasted operations (if not already updated)
    // Useful for integrations without explorers. Not on a bounded round: it starts from an empty
    // history, and a confirmation older than the walk's cut would sit below a gap nothing revisits.
    // Those stay pending until a round that reaches them.
    const operationsToRefresh = newOpsBounded
      ? []
      : initialAccount?.pendingOperations.filter(
          pendingOp =>
            pendingOp.hash && // operation has been broadcasted
            !newOpsWithSubs.some(newOp => pendingOp.hash === newOp.hash), // operation is not confirmed yet
        );
    const confirmedOperations =
      bridgeApi.refreshOperations && operationsToRefresh?.length
        ? await bridgeApi.refreshOperations(operationsToRefresh)
        : [];
    const newOperations = [...confirmedOperations, ...newOpsWithSubs];
    // A parent carried over from `oldOps` keeps the sub-operations it was stored with, some of
    // which the token bound may just have evicted; relinked here, against the same index the
    // parents built this round used, so every retained parent points at what is actually stored.
    // A state-driven confirmation reads again below the newest stored operation, where the indexer
    // may list a transaction late, even below every stored one; the store bound still applies.
    const mergedOperations = (
      (stateDriven ? mergeOpsKeepingOlder : mergeOps)(
        discardOld
          ? []
          : withoutRereadTransactions(
              relinkSubOperations(withoutModuleRemovals(oldOps), confirmedSubOperationIndex),
              newOperations,
              stateDriven,
            ),
        newOperations,
      ) as OperationCommon[]
    ).filter(op => op.type !== "IN" || !failedIncomingHashes.has(op.hash));
    // Store bound: `mergeOps` returns newest-first (its own contract), so keeping the head keeps
    // the newest -- this also keeps `minHeight` correct on the next sync, since it derives from
    // the newest stored operation, which the head always retains. Cut on transactions rather than
    // on a row index: `buildParentOperations` emits two top-level rows for a self-send, and a flat
    // slice at that boundary would persist one and lose its sibling for good.
    const operations = boundByTransaction(mergedOperations, maxOperations);

    const storedHashes = new Set(oldOps.map(op => op.hash));
    const unseenOps = newOps.filter(op => !storedHashes.has(op.hash));
    // Only the positions this read returned: a known pool that shows none (a deposit its pool has not
    // executed yet, say) is still probed for the window, or the empty positions saved would drop it.
    const positionIds = new Set(balanceRes.filter(hasStake).map(b => b.stake.delegate));
    // Only a recent staking call can name a pool the listing has not indexed yet, or one that has not
    // executed the call yet, a sync from scratch included: its listing may lag behind the history.
    const syncedAt = Date.now();
    const stakingCallValidatorId = (op: (typeof unseenOps)[number]): string | undefined => {
      if (bridgeApi.getStakingCallValidatorId) return bridgeApi.getStakingCallValidatorId(op);
      return op.type === "STAKE" || op.type === "DELEGATE" ? op.recipients[0] : undefined;
    };
    // From scratch, every recent call counts: a stored one may come from another bridge whose own
    // pending candidates this sync does not read.
    const newValidatorIds = [
      ...new Set(
        (syncFromScratch ? newOps : unseenOps)
          .filter(
            op =>
              !op.hasFailed && syncedAt - new Date(op.date).getTime() < HISTORY_RECHECK_WINDOW_MS,
          )
          .flatMap(op => {
            const validatorId = stakingCallValidatorId(op);
            return validatorId ? [validatorId] : [];
          })
          .filter(validatorId => !positionIds.has(validatorId)),
      ),
    ];
    const historyRecheck = stateDriven
      ? nextHistoryRecheck({
          mark: initialAccount?.historyRecheck,
          now: Date.now(),
          walkFailed,
          syncFromScratch,
          readOperations: newOps.length > 0,
          unseen: unseenOps.length > 0,
          unsettled:
            !!bridgeApi.isOperationSettled &&
            newOps.some(op => !bridgeApi.isOperationSettled?.(op)),
          unsettledUnseen:
            !!bridgeApi.isOperationSettled &&
            unseenOps.some(op => !bridgeApi.isOperationSettled?.(op)),
          refunded: isRefund(spendableBalance, operations),
          // With a zero spendable balance, the total tells a change, as for the reads above.
          spendableChanged:
            spendableBalance.toString() !== initialAccount?.spendableBalance?.toFixed() ||
            (spendableBalance === 0n &&
              nativeBalance.toString() !== initialAccount?.balance?.toFixed()),
          spendable: spendableBalance.toString(),
          balance: spendableBalance === 0n ? nativeBalance.toString() : undefined,
          // From scratch, the confirmation starts at the newest operation, not the whole history again,
          // or lower when an operation whose outcome is missing sits below it.
          readFromHeight: syncFromScratch
            ? Math.min(
                operations[0]?.blockHeight ?? 0,
                ...newOps
                  .filter(op => bridgeApi.isOperationSettled?.(op) === false)
                  .map(op => op.blockHeight ?? 0),
              )
            : minHeight,
          newValidatorIds,
          // A candidate that shows no position is read again: its staking call may have been indexed
          // before the pool executed it.
          unresolvedValidatorIds: candidateValidatorIds.filter(id => !positionIds.has(id)),
          listing:
            !!bridgeApi.needsValidatorListing &&
            unseenOps.some(op => bridgeApi.needsValidatorListing?.(op)),
        })
      : undefined;
    const stakingEnabled =
      bridgeApi.stakingSupported ?? (delegationsCount > 0 || unbondingsCount > 0);
    let stakingShape: {
      stakingResources?: StakingResources;
      stakingPositions?: StakingPositionOnAccount[];
    } = {};

    const enrichedStakingResources =
      stakingEnabled && bridgeApi.enrichStakingResources && stakingResources
        ? await bridgeApi
            .enrichStakingResources(currency, address, operations, stakingResources)
            .catch(e => {
              log(
                "generic-coin-framework",
                "enrichStakingResources failed, falling back to base staking resources",
                { error: e instanceof Error ? e.message : String(e) },
              );
              return stakingResources;
            })
        : stakingResources;

    if (usesStakingPositions) {
      stakingShape = { stakingPositions };
    } else if (stakingEnabled) {
      stakingShape = { stakingResources: enrichedStakingResources };
    }

    // A shared xpub makes `sameAccountIdentity` merge the accounts.
    const isXpubShared =
      bridgeApi.addressLookup !== undefined &&
      !getDerivationScheme({ derivationMode, currency }).includes("<account>");

    const res: Partial<Account> & {
      stakingResources?: StakingResources;
      stakingPositions?: StakingPositionOnAccount[];
    } = {
      ...chainSpecificShape,
      id: accountId,
      // `||` (not `??`): a device getAddress may return an empty-string publicKey (e.g. when the
      // chain code is not requested); treat "" as absent and fall back rather than storing a blank xpub.
      xpub: isXpubShared ? undefined : rest?.publicKey || initialAccount?.xpub || address,
      blockHeight: operations.length === 0 ? 0 : blockInfo.height || initialAccount?.blockHeight,
      balance: new BigNumber(nativeBalance.toString()),
      spendableBalance: new BigNumber(spendableBalance.toString()),
      // Set even when absent so rows from a previous sync never survive the merge.
      balances: poolRows.length > 0 ? toAccountPoolRows(poolRows, stakeRows) : undefined,
      operations,
      subAccounts,
      // `operations.length`, i.e. the retained count once a bound applies, not the account's true
      // count -- kept consistent with what is actually displayed rather than tracking a real
      // count this bridge has no source of truth for. A bounded sync is still distinguishable via
      // the `paginateOperations` log line (see `resolveOperationHistoryBound` above), which is
      // this task's observability requirement; whether `operationsCount` itself should carry a
      // different meaning is being decided on `account-data`'s own bridge (draft PRs #21560 and
      // #21566) and is out of scope here.
      operationsCount: operations.length,
      // A kept history keeps the hash it was read under: empty after the legacy sync, so the next
      // sync starts over; the previous one for a stored empty account, which stays recognised.
      syncHash: keptStoredHistory ? (initialAccount?.syncHash ?? "") : syncHash,
      ...(moduleRead ? { accountModule: moduleRead.record } : {}),
      // key omitted rather than set to undefined: jsHelpers merges `{ ...a, ...shape }`, so a failed
      // readiness lookup retains the last persisted value instead of clearing it.
      ...(readiness !== undefined ? { readiness } : {}),
      ...(sequence !== undefined ? { sequence } : {}),
      // Set to undefined, not omitted, to clear a stored mark: the merge in `makeSync` keeps a
      // stored value for a key that is absent.
      ...(stateDriven || initialAccount?.historyRecheck !== undefined ? { historyRecheck } : {}),
      ...stakingShape,
    };
    return res;
  };
}
