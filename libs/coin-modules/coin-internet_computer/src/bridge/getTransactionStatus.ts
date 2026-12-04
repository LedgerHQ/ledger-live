import {
  AmountRequired,
  InvalidAddress,
  InvalidAddressBecauseDestinationIsAlsoSource,
  NotEnoughBalance,
  RecipientRequired,
} from "@ledgerhq/ledger-wallet-framework/errors";
import { Account, AccountBridge } from "@ledgerhq/types-live";
import { Principal } from "@icp-sdk/core/principal";
import BigNumber from "bignumber.js";
import {
  getNeuronActionPermissions,
  getNeuronDissolveDurationSeconds,
  minTopUpAmount,
  neuronCanAddHotKey,
  neuronCanBeSplit,
  neuronCanDisburse,
  neuronCanSpawn,
  neuronCanStakeMaturity,
  neuronStake,
  parseNeuronId,
} from "../common-logic/neuron";
import {
  E8S_PER_ICP,
  FOLLOWABLE_TOPICS,
  MAX_FOLLOWEES_PER_TOPIC,
  MAX_HOT_KEYS_PER_NEURON,
  NNS_MAXIMUM_DISSOLVE_DELAY,
  NNS_MINIMUM_DISSOLVE_DELAY,
  SECONDS_IN_DAY,
} from "../consts";
import {
  ICPCreateNeuronWarning,
  ICPDisburseNotAllowed,
  ICPDissolveDelayGTMax,
  ICPDissolveDelayLTCurrent,
  ICPDissolveDelayLTMin,
  ICPDuplicateFollowee,
  ICPFeeChanged,
  ICPFolloweeIsSelf,
  ICPFollowTopicNotAllowed,
  ICPHotKeyAlreadyExists,
  ICPHotKeyIsController,
  ICPIncreaseStakeWarning,
  ICPInvalidDissolveDelayIncrease,
  ICPInvalidFolloweeId,
  ICPInvalidHotKey,
  ICPInvalidPercentage,
  ICPNeuronNotFound,
  ICPSpawnNotAllowed,
  ICPSplitNotAllowed,
  ICPStakeMaturityNotAllowed,
  ICPStakeMemoNotRecoverable,
  ICPStartDissolvingNotAllowed,
  ICPStopDissolvingNotAllowed,
  ICPTooManyFollowees,
  ICPTooManyHotKeys,
  ICPTopUpBelowMinimumStake,
  InvalidMemoICP,
  NotEnoughTransferAmount,
} from "../errors";
import type { IcpContext } from "../config";
import { type IcpParams, getParams } from "../tuning";
import { validateAddress } from "../logic/validation";
import { validateMemo } from "../logic/validateMemo";
import { ICPAccount, ICPNeuron, TRANSFER_TYPES, Transaction, TransactionStatus } from "../types";
import { getAddress } from "./bridgeHelpers/addresses";

const isValidPrincipal = (text?: string): boolean => {
  if (!text) return false;
  try {
    Principal.fromText(text);
    return true;
  } catch {
    return false;
  }
};

const validateRecipient = (
  recipient: string,
  address: string,
  currencyName: string,
): Error | undefined => {
  if (!recipient) return new RecipientRequired();
  if (!validateAddress(recipient).isValid) return new InvalidAddress("", { currencyName });
  if (recipient.toLowerCase() === address.toLowerCase()) {
    return new InvalidAddressBecauseDestinationIsAlsoSource();
  }
  return undefined;
};

// The bounds are protocol seconds, but every surface that reports them talks in whole days, so each
// error carries both. A minimum rounds up and a maximum rounds down, keeping the quoted day count
// one the canister would actually accept.
// `count` repeats the day figure because that is the field i18next selects a plural form on, and the
// apps hand the whole error to `t()`. Dropping it would fall the copy back to the generic message.
const belowMin = (minSeconds: number) => {
  const minDays = Math.ceil(minSeconds / SECONDS_IN_DAY);
  return new ICPDissolveDelayLTMin("", { minSeconds, minDays, count: minDays });
};

const aboveMax = (maxSeconds: number) => {
  const maxDays = Math.floor(maxSeconds / SECONDS_IN_DAY);
  return new ICPDissolveDelayGTMax("", { maxSeconds, maxDays, count: maxDays });
};

// New dissolve delay must be >= the current one and within the network bounds (Mission 70).
const validateSetDissolveDelay = (
  neuron: ICPNeuron | undefined,
  dissolveDelay?: string,
): Error | undefined => {
  if (!neuron) return new ICPNeuronNotFound();
  const seconds = Number(dissolveDelay);
  if (!Number.isInteger(seconds) || seconds < 0) {
    return belowMin(NNS_MINIMUM_DISSOLVE_DELAY);
  }
  const requested = BigInt(seconds);
  if (requested < getNeuronDissolveDurationSeconds(neuron)) return new ICPDissolveDelayLTCurrent();
  if (requested < BigInt(NNS_MINIMUM_DISSOLVE_DELAY)) {
    return belowMin(NNS_MINIMUM_DISSOLVE_DELAY);
  }
  if (requested > BigInt(NNS_MAXIMUM_DISSOLVE_DELAY)) {
    return aboveMax(NNS_MAXIMUM_DISSOLVE_DELAY);
  }
  return undefined;
};

const validateIncreaseDissolveDelay = (
  neuron: ICPNeuron | undefined,
  additional?: string,
): Error | undefined => {
  if (!neuron) return new ICPNeuronNotFound();
  const value = Number(additional);
  // Not belowMin: the network minimum is not what an empty or zero entry violates, and quoting it
  // would name a bound the user never crossed.
  if (!Number.isInteger(value) || value <= 0) return new ICPInvalidDissolveDelayIncrease();
  if (
    getNeuronDissolveDurationSeconds(neuron) + BigInt(value) >
    BigInt(NNS_MAXIMUM_DISSOLVE_DELAY)
  ) {
    return aboveMax(NNS_MAXIMUM_DISSOLVE_DELAY);
  }
  return undefined;
};

const validateAddHotKey = (neuron: ICPNeuron | undefined, hotKey?: string): Error | undefined => {
  if (!neuron) return new ICPNeuronNotFound();
  if (!isValidPrincipal(hotKey)) return new ICPInvalidHotKey();
  if (neuron.hotKeys.includes(hotKey!)) return new ICPHotKeyAlreadyExists();
  // Compared against the neuron's own controller rather than the account's derived principal: the
  // controller is what the permission actually duplicates, and it is already on the neuron.
  if (hotKey === neuron.controller) return new ICPHotKeyIsController();
  if (!neuronCanAddHotKey(neuron)) {
    return new ICPTooManyHotKeys("", { max: MAX_HOT_KEYS_PER_NEURON });
  }
  return undefined;
};

const validateRemoveHotKey = (
  neuron: ICPNeuron | undefined,
  hotKey?: string,
): Error | undefined => {
  if (!neuron) return new ICPNeuronNotFound();
  if (!isValidPrincipal(hotKey)) return new ICPInvalidHotKey();
  return undefined;
};

// The pickers offer FOLLOWABLE_TOPICS only, so a refused topic means a transaction assembled some
// other way. Either kind of excluded topic spends the signature for nothing: a retired one is refused
// by the canister after signing, one past the Ledger ICP app's cap is refused on the device.
const validateFollow = (
  neuron: ICPNeuron | undefined,
  followTopic: Transaction["followTopic"],
  followeesIds: readonly string[] = [],
): Error | undefined => {
  if (!neuron) return new ICPNeuronNotFound();
  // Absent is Unspecified, the default the builder applies.
  if (followTopic !== undefined && !(followTopic in FOLLOWABLE_TOPICS)) {
    return new ICPFollowTopicNotAllowed();
  }
  if (followeesIds.length > MAX_FOLLOWEES_PER_TOPIC) {
    return new ICPTooManyFollowees("", { max: MAX_FOLLOWEES_PER_TOPIC });
  }
  const seen = new Set<string>();
  for (const entry of followeesIds) {
    const parsed = parseNeuronId(entry);
    if (parsed.issue) return new ICPInvalidFolloweeId("", { id: entry });
    const { id } = parsed;
    if (seen.has(id)) return new ICPDuplicateFollowee("", { id });
    if (id === neuron.id?.toString()) return new ICPFolloweeIsSelf("", { id });
    seen.add(id);
  }
  return undefined;
};

// Dissolved is the canister's check; the fee floor is where the ledger refuses the transfer the
// canister then makes. The screen withholds Disburse on both, so this catches a snapshot that changed
// after the action was offered — a refusal on device costs a signature to discover.
const validateDisburse = (neuron: ICPNeuron | undefined, fee: bigint): Error | undefined => {
  if (!neuron) return new ICPNeuronNotFound();
  return neuronCanDisburse(neuron, fee) ? undefined : new ICPDisburseNotAllowed();
};

const validateStartDissolving = (neuron: ICPNeuron | undefined): Error | undefined => {
  if (!neuron) return new ICPNeuronNotFound();
  return getNeuronActionPermissions(neuron).canStartDissolving
    ? undefined
    : new ICPStartDissolvingNotAllowed();
};

// The screens gate on this at render, but a dissolving neuron passes its unlock time on its own.
const validateStopDissolving = (neuron: ICPNeuron | undefined): Error | undefined => {
  if (!neuron) return new ICPNeuronNotFound();
  return getNeuronActionPermissions(neuron).canStopDissolving
    ? undefined
    : new ICPStopDissolvingNotAllowed();
};

// refresh_neuron refuses a balance under the minimum stake once the transfer has settled, leaving
// the ICP in the neuron's account until a later top-up reaches it. The shortfall is quoted in ICP,
// the unit the amount field takes, and is the one the last read shows — see minTopUpAmount.
const validateTopUpAmount = (
  neuron: ICPNeuron,
  amount: BigNumber,
  minStake: bigint,
): Error | undefined => {
  const missing = minTopUpAmount(neuron, minStake);
  if (!amount.isInteger() || BigInt(amount.toFixed(0)) >= missing) return undefined;
  return new ICPTopUpBelowMinimumStake("", {
    missing: new BigNumber(missing.toString()).div(E8S_PER_ICP).toString(),
  });
};

type NeuronOpResult = { transaction?: Error; amount?: Error; warning?: Error };

// Build a result omitting undefined slots (keeps the optional props exactly-optional).
const opResult = (transaction?: Error, amount?: Error, warning?: Error): NeuronOpResult => ({
  ...(transaction && { transaction }),
  ...(amount && { amount }),
  ...(warning && { warning }),
});

// The split amount must leave >= MIN on the parent and give the child (amount - fee) >= MIN, i.e.
// MIN + fee <= amount <= mintedStake - MIN (dfinity/ic governance.rs split_neuron).
const validateSplitNeuron = (
  neuron: ICPNeuron | undefined,
  amount: BigNumber,
  { transferFee: fee, minNeuronStake: minStake }: IcpParams,
): NeuronOpResult => {
  if (!neuron) return opResult(new ICPNeuronNotFound());
  // A malformed amount must give a structured error, not a throw: reject a non-finite/non-integer
  // amount up front instead of letting BigInt(amount.toFixed(0)) throw on "NaN".
  if (!amount.isFinite() || !amount.isInteger())
    return opResult(undefined, new NotEnoughTransferAmount());
  const amt = BigInt(amount.toFixed(0));
  if (!neuronCanBeSplit(neuron, fee, minStake))
    return opResult(undefined, new ICPSplitNotAllowed());
  if (amt < minStake + fee) return opResult(undefined, new NotEnoughTransferAmount());
  if (amt > neuronStake(neuron) - minStake) return opResult(undefined, new ICPSplitNotAllowed());
  return opResult();
};

// Percentage is optional (absent ⇒ full maturity); if present it must be an integer 1–100. Validated
// here for a clear error rather than a low-signal candid-encode failure downstream.
const validatePercentage = (percentage?: string | number): Error | undefined => {
  // Absent (undefined / "") ⇒ full maturity; a numeric 0 is an explicit out-of-range value, not "absent".
  if (percentage === undefined || percentage === "") return undefined;
  const value = Number(percentage);
  return Number.isInteger(value) && value >= 1 && value <= 100
    ? undefined
    : new ICPInvalidPercentage();
};

/** Absent percentage means the whole maturity, the same default the canister applies. */
const percentageOrAll = (percentage?: string | number): number =>
  percentage === undefined || percentage === "" ? 100 : Number(percentage);

// The neuron's own state decides both maturity commands, and the screens gate on the same two
// predicates — this is what stops a snapshot that changed between screens reaching the device.
// Reported after the percentage so the field the user typed answers first, as the split validator does.
const validateSpawn = (
  neuron: ICPNeuron | undefined,
  minStake: bigint,
  percentage?: string | number,
): NeuronOpResult => {
  if (!neuron) return opResult(new ICPNeuronNotFound());
  const invalid = validatePercentage(percentage);
  if (invalid) return opResult(invalid);
  return opResult(
    neuronCanSpawn(neuron, minStake, percentageOrAll(percentage))
      ? undefined
      : new ICPSpawnNotAllowed(),
  );
};

const validateStakeMaturity = (
  neuron: ICPNeuron | undefined,
  percentage?: string | number,
): NeuronOpResult => {
  if (!neuron) return opResult(new ICPNeuronNotFound());
  const invalid = validatePercentage(percentage);
  if (invalid) return opResult(invalid);
  // The percentage is not part of this one: the canister has no maturity floor for staking, it just
  // stakes whatever share is there.
  return opResult(neuronCanStakeMaturity(neuron) ? undefined : new ICPStakeMaturityNotAllowed());
};

// Op-specific validation. Governance ops that target a neuron report ICPNeuronNotFound when it is
// unresolved (which also covers a missing neuronId).
const validateNeuronOp = (
  transaction: Transaction,
  params: IcpParams,
  neuron?: ICPNeuron,
): NeuronOpResult => {
  switch (transaction.type) {
    case "create_neuron":
      return opResult(
        undefined,
        transaction.amount.lt(params.minNeuronStake.toString())
          ? new NotEnoughTransferAmount()
          : undefined,
        new ICPCreateNeuronWarning(),
      );
    case "increase_stake":
      return opResult(
        transaction.stakeNonce ? undefined : new ICPStakeMemoNotRecoverable(),
        undefined,
        new ICPIncreaseStakeWarning(),
      );
    case "set_dissolve_delay":
      return opResult(validateSetDissolveDelay(neuron, transaction.dissolveDelay));
    case "increase_dissolve_delay":
      return opResult(validateIncreaseDissolveDelay(neuron, transaction.additionalDissolveDelay));
    case "add_hot_key":
      return opResult(validateAddHotKey(neuron, transaction.hotKeyToAdd));
    case "remove_hot_key":
      return opResult(validateRemoveHotKey(neuron, transaction.hotKeyToRemove));
    case "split_neuron":
      return validateSplitNeuron(neuron, transaction.amount, params);
    case "spawn_neuron":
    case "spawn_neuron_from_maturity":
      return validateSpawn(neuron, params.minNeuronStake, transaction.percentageToSpawn);
    case "stake_maturity":
      return validateStakeMaturity(neuron, transaction.percentageToStake);
    case "follow":
      return opResult(validateFollow(neuron, transaction.followTopic, transaction.followeesIds));
    case "disburse":
      return opResult(validateDisburse(neuron, params.transferFee));
    case "start_dissolving":
      return opResult(validateStartDissolving(neuron));
    case "stop_dissolving":
      return opResult(validateStopDissolving(neuron));
    case "auto_stake_maturity":
    case "refresh_voting_power":
      return opResult(neuron ? undefined : new ICPNeuronNotFound());
    default:
      return opResult();
  }
};

type Spend = {
  amount: BigNumber;
  estimatedFees: BigNumber;
  totalSpent: BigNumber;
  error: Error | undefined;
};

// Governance calls don't debit the ledger, so only transfers carry a fee/amount to spend.
const computeSpend = (account: Account, transaction: Transaction, isTransfer: boolean): Spend => {
  const estimatedFees = isTransfer ? transaction.fees : new BigNumber(0);
  if (isTransfer && transaction.useAllAmount) {
    const totalSpent = account.spendableBalance;
    const amount = totalSpent.minus(estimatedFees);
    const error =
      amount.lte(0) || totalSpent.gt(account.balance) ? new NotEnoughBalance() : undefined;
    return { amount, estimatedFees, totalSpent, error };
  }
  if (isTransfer) {
    const { amount } = transaction;
    const totalSpent = amount.plus(estimatedFees);
    let error: Error | undefined;
    if (amount.eq(0)) error = new AmountRequired();
    else if (totalSpent.gt(account.spendableBalance)) error = new NotEnoughBalance();
    return { amount, estimatedFees, totalSpent, error };
  }
  return { amount: transaction.amount, estimatedFees, totalSpent: estimatedFees, error: undefined };
};

/**
 * The account bridge's `getTransactionStatus`. The fee and minimum stake come from the context's
 * config, read once per call and validated when first used. A transfer whose fee is not the config's was prepared against another
 * config and is refused with ICPFeeChanged.
 */
export const buildGetTransactionStatus =
  (context: IcpContext): AccountBridge<Transaction>["getTransactionStatus"] =>
  async (account, transaction) => {
    const params = getParams(await context.config());
    const errors: TransactionStatus["errors"] = {};
    const warnings: TransactionStatus["warnings"] = {};

    const { type, recipient } = transaction;
    const { address } = getAddress(account);
    const neurons = (account as ICPAccount).neurons?.fullNeurons ?? [];
    const neuron = transaction.neuronId
      ? neurons.find(n => n.id?.toString() === transaction.neuronId)
      : undefined;
    const isTransfer = TRANSFER_TYPES.has(type);

    if (!validateAddress(address).isValid) {
      errors.sender = new InvalidAddress("", { currencyName: account.currency.name });
    }
    if (isTransfer) {
      if (!transaction.fees.eq(params.transferFee.toString())) errors.fees = new ICPFeeChanged();
      // memo is carried only on ledger-canister transfers; governance ops never send it, so a stale
      // memo value must not block them.
      if (!validateMemo(transaction.memo)) errors.transaction = new InvalidMemoICP();
      const recipientError = validateRecipient(recipient, address, account.currency.name);
      if (recipientError) errors.recipient = recipientError;
    }

    const op = validateNeuronOp(transaction, params, neuron);
    if (op.transaction) errors.transaction = op.transaction;
    if (op.amount) errors.amount = op.amount;
    if (op.warning) warnings.staking = op.warning;

    const spend = computeSpend(account, transaction, isTransfer);
    if (spend.error && !errors.amount) errors.amount = spend.error;
    // Judged on the amount that will actually move, which for "send max" only computeSpend knows. An
    // empty entry is AmountRequired's to report.
    if (type === "increase_stake" && neuron && !errors.amount && spend.amount.gt(0)) {
      const floor = validateTopUpAmount(neuron, spend.amount, params.minNeuronStake);
      if (floor) errors.amount = floor;
    }

    return {
      errors,
      warnings,
      estimatedFees: spend.estimatedFees,
      amount: spend.amount,
      totalSpent: spend.totalSpent,
    };
  };
