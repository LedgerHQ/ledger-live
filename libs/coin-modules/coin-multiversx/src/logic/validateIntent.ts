import type {
  Balance,
  FeeEstimation,
  StakingTransactionIntent,
  TransactionIntent,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/index";
import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies";
import {
  AmountRequired,
  FeeTooHigh,
  InvalidAddress,
  InvalidAddressBecauseDestinationIsAlsoSource,
  NotEnoughBalance,
  RecipientRequired,
} from "@ledgerhq/ledger-wallet-framework/errors";
import type { MultiversXNetworkApi } from "../network/api";
import { isValidAddress } from "./validateAddress";
import { estimateFees } from "./transaction/estimateFees";
import { getStakes } from "./staking/getStakes";
import { getCustomGasLimit, getGasAndData, getMinGasLimitForData } from "./utils";
import {
  GasLessThanEstimate,
  MultiversXDelegationBelowMinimumError,
  MultiversXMinDelegatedAmountError,
  MultiversXMinUndelegatedAmountError,
  NotEnoughEGLDForFees,
} from "../errors";
import { MIN_DELEGATION_AMOUNT } from "../constants";
import { multiversxDefaults } from "../config";

function findNativeBalance(balances: Balance[]): bigint {
  const b = balances.find(b => b.asset.type === "native");
  return b ? b.value - (b.locked ?? 0n) : 0n;
}

function findEsdtBalance(balances: Balance[], assetReference: string): bigint {
  const b = balances.find(
    b =>
      b.asset.type === "esdt" &&
      "assetReference" in b.asset &&
      b.asset.assetReference === assetReference,
  );
  return b ? b.value : 0n;
}

const STAKING_TYPES = new Set([
  "delegate",
  "reDelegateRewards",
  "unDelegate",
  "claimRewards",
  "withdraw",
  "stake.createAccount",
  "stake.undelegate",
  "stake.withdraw",
]);

const AMOUNT_OPTIONAL_TYPES = new Set([
  "unDelegate",
  "stake.undelegate",
  "withdraw",
  "stake.withdraw",
  "reDelegateRewards",
  "claimRewards",
]);

const MIN_DELEGATION = BigInt(MIN_DELEGATION_AMOUNT.toFixed(0));

const FORMATTED_MIN_DELEGATION = formatCurrencyUnit(
  multiversxDefaults.multiversx.unit,
  MIN_DELEGATION_AMOUNT,
  { showCode: true },
);

/** ESDT asset reference if this intent is a token transfer, else undefined. */
function getEsdtReference(
  intent: TransactionIntent | StakingTransactionIntent,
): string | undefined {
  const asset = intent.asset;

  if (asset.type === "esdt" && "assetReference" in asset && asset.assetReference) {
    return asset.assetReference;
  }

  return undefined;
}

// The generic bridge sends a user-set gas limit as `customGasLimit` and signs with it.
function applyCustomGasLimit(
  parameters: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  const customGasLimit = parameters?.customGasLimit;
  if (customGasLimit === undefined || customGasLimit === null) return parameters;

  return { ...parameters, gasLimit: customGasLimit };
}

function isGasLimitTooLow(
  intent: TransactionIntent | StakingTransactionIntent,
  parameters: Record<string, unknown> | undefined,
): boolean {
  const gasLimit = getCustomGasLimit(parameters);
  if (typeof gasLimit !== "bigint") return false;

  const data = getGasAndData(intent).data;
  return gasLimit < getMinGasLimitForData(data);
}

// The balance checks (and native send-max) need a real fee, not 0.
// A gas limit below the data cost can't be priced: errors.gasLimit reports it.
async function getEstimatedFees(
  intent: TransactionIntent | StakingTransactionIntent,
  customFees: FeeEstimation | undefined,
  gasLimitTooLow: boolean,
): Promise<bigint> {
  const providedFees = customFees?.value;
  if (typeof providedFees === "bigint" && providedFees > 0n) return providedFees;
  if (gasLimitTooLow) return 0n;

  const feeParameters = applyCustomGasLimit(customFees?.parameters);
  const estimation = await estimateFees(intent, feeParameters);
  return estimation.value;
}

/** Recipient rule — not required for claimRewards/reDelegateRewards/withdraw. */
function validateRecipient(
  intent: TransactionIntent | StakingTransactionIntent,
  txType: string,
  assetType: string,
  isClaimRewards: boolean,
  isStaking: boolean,
): Error | undefined {
  const recipientRequired =
    !isClaimRewards &&
    txType !== "reDelegateRewards" &&
    txType !== "withdraw" &&
    txType !== "stake.withdraw";
  if (!recipientRequired) return undefined;

  if (!intent.recipient) return new RecipientRequired();
  if (intent.sender === intent.recipient && assetType === "native" && !isStaking) {
    return new InvalidAddressBecauseDestinationIsAlsoSource();
  }
  if (!isValidAddress(intent.recipient)) {
    return new InvalidAddress("", { currencyName: "MultiversX" });
  }
  return undefined;
}

/** ESDT transfer: token amount vs token balance, fees vs native spendable. */
function validateEsdtSpend(
  amount: bigint,
  esdtAvailable: bigint,
  estimatedFees: bigint,
  nativeSpendable: bigint,
  isAmountRequired: boolean,
): { errors: Record<string, Error>; totalSpent: bigint } {
  const errors: Record<string, Error> = {};
  if (isAmountRequired && amount <= 0n) {
    errors.amount = new AmountRequired();
  } else if (amount > esdtAvailable) {
    errors.amount = new NotEnoughBalance();
  } else if (estimatedFees > nativeSpendable) {
    errors.amount = new NotEnoughEGLDForFees();
  }
  return { errors, totalSpent: estimatedFees };
}

async function isRemainingDelegationBelowMinimum(
  api: MultiversXNetworkApi,
  intent: TransactionIntent | StakingTransactionIntent,
  amount: bigint,
): Promise<boolean> {
  const stakes = await getStakes(api, intent.sender);
  const delegation = stakes.items.find(
    stake => stake.state === "active" && stake.delegate === intent.recipient,
  );
  const remaining = (delegation?.amountDeposited ?? 0n) - amount;
  return remaining > 0n && remaining < MIN_DELEGATION;
}

function getNativeAmount(
  intent: TransactionIntent | StakingTransactionIntent,
  amount: bigint,
  estimatedFees: bigint,
  nativeSpendable: bigint,
): bigint {
  const useAllAmount = (intent as TransactionIntent).useAllAmount === true;
  const isNativeSend = intent.asset.type === "native" && !STAKING_TYPES.has(intent.type);
  if (!useAllAmount || !isNativeSend) return amount;

  return nativeSpendable > estimatedFees ? nativeSpendable - estimatedFees : 0n;
}

/** Native EGLD transfer or staking op: amount rules + native spendable check. */
async function validateNativeSpend(
  api: MultiversXNetworkApi,
  intent: TransactionIntent | StakingTransactionIntent,
  amount: bigint,
  estimatedFees: bigint,
  nativeSpendable: bigint,
  isAmountRequired: boolean,
): Promise<{ errors: Record<string, Error>; totalSpent: bigint }> {
  const errors: Record<string, Error> = {};
  const txType = intent.type;
  const assetType = intent.asset.type;
  const isStaking = STAKING_TYPES.has(txType);
  const isDelegate = txType === "delegate" || txType === "stake.createAccount";
  const isUndelegate = txType === "unDelegate" || txType === "stake.undelegate";

  const isBelowMinimum = amount < MIN_DELEGATION;

  if (isAmountRequired && amount <= 0n) {
    errors.amount = new AmountRequired();
  } else if (isDelegate && isBelowMinimum) {
    errors.amount = new MultiversXMinDelegatedAmountError("", {
      formattedAmount: FORMATTED_MIN_DELEGATION,
    });
  } else if (isUndelegate && isBelowMinimum) {
    errors.amount = new MultiversXMinUndelegatedAmountError("", {
      formattedAmount: FORMATTED_MIN_DELEGATION,
    });
  } else if (isUndelegate && (await isRemainingDelegationBelowMinimum(api, intent, amount))) {
    errors.amount = new MultiversXDelegationBelowMinimumError("", {
      formattedAmount: FORMATTED_MIN_DELEGATION,
    });
  }

  // delegate / stake.createAccount move `amount` EGLD to the staking contract,
  // so they consume amount + fees. unDelegate / claimRewards / reDelegate /
  // withdraw carry value 0 and only consume fees.
  const consumesNativeAmount = (assetType === "native" && !isStaking) || isDelegate;
  const spends = consumesNativeAmount ? amount + estimatedFees : estimatedFees;
  if (!errors.amount && spends > nativeSpendable) {
    errors.amount = consumesNativeAmount ? new NotEnoughBalance() : new NotEnoughEGLDForFees();
  }
  return { errors, totalSpent: spends };
}

/**
 * Validate a MultiversX transaction intent.
 *
 * Rules:
 * - recipient required and valid for send/delegate
 * - amount > 0 for send, delegate and ESDT transfers, unless sending max
 * - for native: amount + fees <= spendable
 * - for ESDT: token amount <= esdt balance AND fees (native) <= native spendable
 * - for staking delegate/unDelegate: amount >= MIN_DELEGATION_AMOUNT (1 EGLD)
 * - unDelegate leaves either nothing or at least MIN_DELEGATION_AMOUNT delegated
 * - warns when a native send costs more than a tenth of its amount in fees
 */
export async function validateIntent(
  api: MultiversXNetworkApi,
  intent: TransactionIntent | StakingTransactionIntent,
  balances: Balance[],
  customFees?: FeeEstimation,
): Promise<TransactionValidation> {
  const warnings: Record<string, Error> = {};

  const txType = intent.type;
  const assetType = intent.asset.type;
  const isClaimRewards = txType === "claimRewards";
  const isStaking = STAKING_TYPES.has(txType);
  const useAllAmount = (intent as TransactionIntent).useAllAmount === true;
  const isAmountRequired = !useAllAmount && !AMOUNT_OPTIONAL_TYPES.has(txType);

  const nativeSpendable = findNativeBalance(balances);
  const esdtReference = getEsdtReference(intent);
  const esdtAvailable = esdtReference ? findEsdtBalance(balances, esdtReference) : 0n;

  // ESDT send-max resolves first: the amount is in the data field, and the fee grows with it.
  let amount = esdtReference && useAllAmount ? esdtAvailable : intent.amount;

  const pricedIntent = { ...intent, amount };
  const feeParameters = applyCustomGasLimit(customFees?.parameters);
  const gasLimitTooLow = isGasLimitTooLow(pricedIntent, feeParameters);
  const estimatedFees = await getEstimatedFees(pricedIntent, customFees, gasLimitTooLow);

  const errors: Record<string, Error> = {};
  const recipientError = validateRecipient(intent, txType, assetType, isClaimRewards, isStaking);
  if (recipientError) errors.recipient = recipientError;
  if (gasLimitTooLow) errors.gasLimit = new GasLessThanEstimate();

  let spend: { errors: Record<string, Error>; totalSpent: bigint };

  if (esdtReference) {
    spend = validateEsdtSpend(
      amount,
      esdtAvailable,
      estimatedFees,
      nativeSpendable,
      isAmountRequired,
    );
  } else {
    amount = getNativeAmount(intent, amount, estimatedFees, nativeSpendable);
    if (txType === "send" && amount < estimatedFees * 10n) {
      warnings.feeTooHigh = new FeeTooHigh();
    }
    spend = await validateNativeSpend(
      api,
      intent,
      amount,
      estimatedFees,
      nativeSpendable,
      isAmountRequired,
    );
  }
  Object.assign(errors, spend.errors);

  return {
    errors,
    warnings,
    estimatedFees,
    amount,
    totalSpent: spend.totalSpent,
  };
}
