import {
  decodeAccountId,
  encodeAccountId,
  getSyncHash,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import { GetAccountShape, mergeOps } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { getDerivationScheme } from "@ledgerhq/ledger-wallet-framework/derivation";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { log } from "@ledgerhq/logs";
import BigNumber from "bignumber.js";
import groupBy from "lodash/groupBy";
import { resolveOperationHistoryBound } from "../../operationHistoryBound";
import { getCoinModuleApi } from "../../api";
import { buildContext } from "../../api/context";
import { getBridgeApi } from "../../bridge";
import { getAccountRawAssignHooks } from "../../accountRawAssign";
import { descriptorOf } from "../host";
import { toCoreOperation, toLiveOperation } from "../operations";
import { readAccountModule } from "../read";
import { accountUUIDOf } from "../shared";
import type { LegacyAccountIdentity } from "../../../../account/accountDescriptor";
import {
  cleanedOperation,
  extractBalance,
  isIncomingCoreOp,
  isNftCoreOp,
  isSameAddress,
  optionalNumeric,
  sumBalance,
  toAccountPoolRows,
  withDistinctOperationIds,
} from "../../utils";
import {
  buildSubOperationIndex,
  type SubOperationIndex,
} from "@ledgerhq/ledger-wallet-framework/serialization";
import { boundByTransaction } from "../../boundByTransaction";
import { buildSubAccounts, mergeSubAccounts } from "../../buildSubAccounts";
import { buildTokenFeeOperations, type TokenFeeOperation } from "../../tokenFeeOperations";
import type { AssetInfo, Balance, Stake } from "@ledgerhq/coin-module-framework/api/types";
import type { OperationCommon } from "../../types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type {
  Account,
  AccountIdParams,
  AccountReadiness,
  OperationType,
  StakingDelegation,
  StakingDelegationStatus,
  StakingPositionDetails,
  StakingResources,
  StakingUnbonding,
} from "@ledgerhq/types-live";

export function isInternalLiveOp(operation: OperationCommon): boolean {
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
 * True when the native op is outbound with value equal to fee (fees-only). The account module
 * leaves at 0 the fee of a send another account paid, so such a send keeps its amount whatever it
 * is. A fee paid in another asset is no native fee: its value and `fee` are both 0.
 */
function isFeesOnlyNativeOp(op: OperationCommon): boolean {
  return (
    op.type === "OUT" &&
    op.value !== null &&
    op.fee != null &&
    op.value.eq(op.fee) &&
    !hasNonNativeFee(op)
  );
}

/**
 * True for the FEES row the account module adds when the account paid the fee of a transaction it
 * sent no native coin in: it names no recipient, so it takes the token's counterparty.
 */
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
  accountId: string,
  subOperations: OperationCommon[],
  internalOperations: OperationCommon[],
  feeRecipients: string[],
): OperationCommon[] {
  const out: OperationCommon[] = [];
  for (const nativeOp of nativeOps) {
    // Native outgoing operation with value 0 (only fees) => output as single FEES op
    if (isFeesOnlyNativeOp(nativeOp)) {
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
          extra: nativeOp.extra,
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
          ...(isRecipientlessFeesOp(nativeOp) ? { recipients: feeRecipients } : {}),
          subOperations,
          internalOperations,
        }),
      );
    }
  }
  return out;
}

export const TOKEN_OPT_TYPES = new Set<OperationType>(["OPT_IN", "OPT_OUT", "OPT_EDIT"]);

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
  accountId: string,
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
    extra: referenceOp.extra,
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
  accountId: string,
  address: string,
  tokenOptParentRow: boolean,
): OperationCommon[] {
  const nativeOps = transactionOps.filter(isNativeLiveOp);
  // subOperationIndex holds types-live Operation[]; we use OperationCommon in this bridge
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- framework type vs bridge type
  const subOperations = (subOperationIndex.get(hash) ?? []) as OperationCommon[];

  // If transaction has native ops, use them as parents
  if (nativeOps.length > 0) {
    const tokenOp = transactionOps.find(op => !isNativeLiveOp(op));
    return parentOpsFromNativeOps(
      nativeOps,
      accountId,
      subOperations,
      internalOperations,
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
  accountId: string,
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
      extra: firstInternal.extra,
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
export function buildParentOperations(
  // Built once for all transactions rather than once per hash — the group-once pattern below
  // already applies to the other side of this join (transactions grouped by hash); this applies it
  // to the sub-account side.
  subOperationIndex: SubOperationIndex,
  newNonInternalOperations: OperationCommon[],
  newInternalOperations: OperationCommon[],
  accountId: string,
  address: string,
  tokenOptParentRow: boolean,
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

// Default: the lower-cased reference alone, as a chain's balance response and its own derivations
// can disagree on casing. With `exactAssetMatch`: the exact (owner, reference) pair.
function assetKey(asset: AssetInfo, exactAssetMatch?: boolean): string | undefined {
  if (!("assetReference" in asset) || !asset.assetReference) return undefined;
  return exactAssetMatch
    ? JSON.stringify([asset.assetOwner, asset.assetReference])
    : asset.assetReference.toLowerCase();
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

/**
 * The `AccountUUID` of the account a sync reads: the stored account's, or at a scan the one its
 * shape will have, so the account data source finds the same stores once the account is added.
 */
export function syncedAccountUUID(
  initialAccount: Account | undefined,
  scanned: Omit<LegacyAccountIdentity, "xpub">,
): string | undefined {
  return accountUUIDOf(initialAccount ?? { ...scanned, xpub: undefined });
}

// The account module stores details as JSON, where a bigint comes back as a decimal string.
function isIntegerAmount(value: unknown): value is bigint | string {
  return typeof value === "bigint" || (typeof value === "string" && /^\d+$/.test(value));
}

export function genericGetAccountShape(network: string, kind: string): GetAccountShape {
  return async (info, syncConfig) => {
    const { address, initialAccount, currency, derivationMode, rest } = info;
    const coinModuleApi = await getCoinModuleApi(currency.id, kind);
    const context = buildContext(currency.id);
    const bridgeApi = await getBridgeApi(currency, network);

    const chainSpecificValidation = bridgeApi.getChainSpecificRules;
    if (chainSpecificValidation) {
      chainSpecificValidation.getAccountShape(address);
    }
    // `getAccountInfo` (ADR-045) is fetched only when a family declares a mapper: coin-tezos
    // implements the fetch without one, so an unconditional call would add a request to every tezos
    // sync for a result nothing reads.
    //
    // Deliberately uncaught, unlike `validatorsPromise` / `readinessPromise` below: what this hook
    // returns is the family's contract, and a family whose contribution is optional catches inside
    // its own hook and returns undefined.
    const buildShape = bridgeApi.buildAccountShape;
    const chainSpecificShapePromise = buildShape
      ? Promise.resolve(coinModuleApi.getAccountInfo?.(context, address)).then(accountInfo =>
          buildShape(address, accountInfo),
        )
      : Promise.resolve(undefined);
    chainSpecificShapePromise.catch(() => undefined);
    const accountId = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: currency.id,
      derivationMode,
      ...(bridgeApi.accountIdFromPublicKey
        ? publicKeyAccountIdBasis(initialAccount, rest?.publicKey, address)
        : { xpubOrAddress: address }),
    });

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

    const readinessPromise: Promise<AccountReadiness | undefined> = bridgeApi.getAccountReadiness
      ? bridgeApi.getAccountReadiness(currency, address).catch(e => {
          log("generic-coin-framework", "getAccountReadiness failed, leaving readiness undefined", {
            error: e instanceof Error ? e.message : String(e),
          });
          return undefined;
        })
      : Promise.resolve(undefined);

    const sequencePromise: Promise<number | undefined> = bridgeApi.accountSequenceSupported
      ? coinModuleApi.getNextSequence(context, address).then(Number)
      : Promise.resolve(undefined);

    const tokensSyncHash = await getSyncHash(currency.id, syncConfig.blacklistedTokenIds);
    const syncHash = bridgeApi.syncVersion
      ? `${tokensSyncHash}-${bridgeApi.syncVersion}`
      : tokensSyncHash;
    const syncFromScratch = initialAccount?.syncHash !== syncHash;

    const { maxOperations } = resolveOperationHistoryBound(currency.id, network);

    const [moduleRead, blockInfo, validators, readiness, chainSpecificShape, sequence] =
      await Promise.all([
        readAccountModule({
          currency,
          kind,
          bridgeApi,
          descriptor: descriptorOf({
            currencyId: currency.id,
            index: info.index,
            key: address,
            derivationPath: info.derivationPath,
          }),
          record: syncFromScratch ? undefined : initialAccount?.accountModule,
          maxOperations,
          accountUUID: syncedAccountUUID(initialAccount, {
            id: accountId,
            derivationMode,
            index: info.index,
            currency,
            freshAddress: address,
          }),
        }),
        coinModuleApi.lastBlock(context),
        validatorsPromise,
        readinessPromise,
        chainSpecificShapePromise,
        sequencePromise,
      ]);
    const balanceRes = moduleRead.balances;

    const { fromOperationExtraRaw: reviveFamilyExtra } = await getAccountRawAssignHooks(network);
    const usableOperations = moduleRead.operations.filter(op => {
      const coreOp = toCoreOperation(op);
      return !isNftCoreOp(coreOp) && !(isIncomingCoreOp(coreOp) && coreOp.tx.failed);
    });
    let newOps = usableOperations.map(op =>
      toLiveOperation(accountId, op, reviveFamilyExtra),
    ) as OperationCommon[];
    if (bridgeApi.adaptOperations) {
      newOps = bridgeApi.adaptOperations(address, newOps, blockInfo) as OperationCommon[];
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

    // A token account fully swept to zero can disappear from the balance response (some chains
    // only return non-zero holdings): a stored sub-account missing from it is reported at zero, or
    // its balance and operations would stay frozen at their pre-sweep state.
    const getAssetFromToken = bridgeApi.getAssetFromToken;
    // Keyed by `assetKey`, lower-cased by default: a chain's balance-listing response and its own
    // `getAssetFromToken` derivation aren't guaranteed to agree on reference casing (Stacks).
    const freshAssetKeys = new Set(
      freshTokenAssetsBalances
        .map(b => assetKey(b.asset, bridgeApi.exactAssetMatch))
        .filter((key): key is string => !!key),
    );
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
          ...(isIntegerAmount(sharesRaw) ? { shares: new BigNumber(sharesRaw.toString()) } : {}),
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

    const readTokenBalances = allTokenAssetsBalances;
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
    // The module's history is the whole history: each sub-account is rebuilt from it, and only what
    // the chain cannot give back (pending operations, swap history, balance history, creation
    // date) is carried over from the stored one, unless the sync starts from scratch.
    const storedSubAccounts = syncFromScratch ? [] : (initialAccount?.subAccounts ?? []);
    const subAccounts = mergeSubAccounts(
      storedSubAccounts.map(sa => ({ ...sa, operations: [] })),
      newSubAccounts,
      maxOperations,
    );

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
    );
    // Try to refresh known pending and broadcasted operations (if not already updated)
    // Useful for integrations without explorers.
    const operationsToRefresh = initialAccount?.pendingOperations.filter(
      pendingOp =>
        pendingOp.hash && // operation has been broadcasted
        !newOpsWithSubs.some(newOp => pendingOp.hash === newOp.hash), // operation is not confirmed yet
    );
    const confirmedOperations =
      bridgeApi.refreshOperations && operationsToRefresh?.length
        ? await bridgeApi.refreshOperations(operationsToRefresh)
        : [];
    // Cut on transactions rather than on a row index: `buildParentOperations` emits two top-level
    // rows for a self-send, and a flat slice at that boundary would lose its sibling.
    const listedOperations = [...confirmedOperations, ...newOpsWithSubs];
    const listedIds = new Set(listedOperations.map(op => op.id));
    const storedStillListed = syncFromScratch
      ? []
      : (initialAccount?.operations ?? []).filter(op => listedIds.has(op.id));
    const operations = boundByTransaction(
      mergeOps(storedStillListed, listedOperations) as OperationCommon[],
      maxOperations,
    );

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
      syncHash,
      accountModule: moduleRead.record,
      // key omitted rather than set to undefined: jsHelpers merges `{ ...a, ...shape }`, so a failed
      // readiness lookup retains the last persisted value instead of clearing it.
      ...(readiness !== undefined ? { readiness } : {}),
      ...(sequence !== undefined ? { sequence } : {}),
      // Set to undefined, not omitted, to clear a mark a previous sync stored: the merge in
      // `makeSync` keeps a stored value for a key that is absent.
      ...(initialAccount?.historyRecheck !== undefined ? { historyRecheck: undefined } : {}),
      ...stakingShape,
    };
    return res;
  };
}
