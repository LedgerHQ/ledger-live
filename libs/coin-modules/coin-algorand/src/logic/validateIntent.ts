import {
  Balance,
  FeeEstimation,
  TransactionIntent,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/types";
import {
  InvalidAddress,
  RecipientRequired,
  InvalidAddressBecauseDestinationIsAlsoSource,
  AmountRequired,
  FeeNotLoaded,
  FeeTooHigh,
  NotEnoughBalance,
  NotEnoughBalanceInParentAccount,
  NotEnoughBalanceBecauseDestinationNotCreated,
} from "@ledgerhq/ledger-wallet-framework/errors";
import { isValidAddress } from "algosdk";
import type { AlgorandContext } from "../config";
import {
  AlgorandASANotOptInInRecipient,
  AlgorandAssetIdNotSet,
  AlgorandMemoExceededSizeError,
  FeeTooLow,
} from "../errors";
import { getAccount } from "../network";
import type { AlgorandMemo, AlgorandOperationMode } from "../types";
import {
  ALGORAND_MIN_ACCOUNT_BALANCE,
  ALGORAND_MIN_FEE,
  computeMinimumBalance,
  isAsaAsset,
} from "./common";
import { validateMemo } from "./validateMemo";

type ModeValidation = Pick<TransactionValidation, "errors" | "warnings" | "amount" | "totalSpent">;

function validateRecipient(
  intent: TransactionIntent<AlgorandMemo>,
  mode: AlgorandOperationMode,
): Error | undefined {
  if (!intent.recipient) {
    return new RecipientRequired();
  }

  if (!isValidAddress(intent.recipient)) {
    return new InvalidAddress();
  }

  if (mode === "send" && intent.sender === intent.recipient) {
    return new InvalidAddressBecauseDestinationIsAlsoSource();
  }

  if (mode === "optIn" && intent.sender !== intent.recipient) {
    return new InvalidAddress();
  }

  return undefined;
}

async function validateOptIn({
  context,
  intent,
  balances,
  fees,
}: {
  context: AlgorandContext;
  intent: TransactionIntent<AlgorandMemo>;
  balances: Balance[];
  fees: bigint;
}): Promise<ModeValidation> {
  const errors: Record<string, Error> = {};

  if (!isAsaAsset(intent.asset)) {
    errors.assetId = new AlgorandAssetIdNotSet();
  }

  const config = await context.config();
  const { assets: heldAssets } = await getAccount(config, intent.sender);
  const nativeBalance = balances.find(b => b.asset.type === "native");
  const onChainReserve = computeMinimumBalance(heldAssets.length, true);
  const lockedReserve = (nativeBalance?.locked ?? 0n) + ALGORAND_MIN_ACCOUNT_BALANCE;
  const value = nativeBalance?.value ?? 0n;

  if (value - lockedReserve < fees || value - onChainReserve < fees) {
    errors.amount = new NotEnoughBalance();
  }

  return { errors, warnings: {}, amount: 0n, totalSpent: fees };
}

type SendFunds = {
  balance: bigint;
  locked: bigint;
  fees: bigint;
  assetReference: string | undefined;
  tokenBalance: Balance | undefined;
};

function resolveSendAmount(intent: TransactionIntent<AlgorandMemo>, funds: SendFunds): bigint {
  if (!intent.useAllAmount) {
    return intent.amount;
  }

  if (funds.assetReference && funds.tokenBalance) {
    return funds.tokenBalance.value;
  }

  const spendable = funds.balance - funds.locked - funds.fees;
  return spendable > 0n ? spendable : 0n;
}

function findSpendError(amount: bigint, totalSpent: bigint, funds: SendFunds): Error | undefined {
  const spendableNative = funds.balance - funds.locked;

  if (!funds.assetReference) {
    return totalSpent > spendableNative ? new NotEnoughBalance() : undefined;
  }

  if (funds.tokenBalance && amount > funds.tokenBalance.value) {
    return new NotEnoughBalance();
  }

  return funds.fees > spendableNative ? new NotEnoughBalanceInParentAccount() : undefined;
}

function findAmountError(
  intent: TransactionIntent<AlgorandMemo>,
  amount: bigint,
  totalSpent: bigint,
  funds: SendFunds,
): Error | undefined {
  if (intent.useAllAmount && amount <= 0n) {
    return new NotEnoughBalance();
  }

  if (funds.assetReference && !funds.tokenBalance) {
    return new NotEnoughBalance();
  }

  if (!intent.useAllAmount && amount <= 0n) {
    return new AmountRequired();
  }

  return findSpendError(amount, totalSpent, funds);
}

async function findRecipientAccountErrors({
  context,
  recipient,
  amount,
  assetReference,
  hasAmountError,
}: {
  context: AlgorandContext;
  recipient: string;
  amount: bigint;
  assetReference: string | undefined;
  hasAmountError: boolean;
}): Promise<Record<string, Error>> {
  const config = await context.config();
  const recipientAccount = await getAccount(config, recipient);

  if (assetReference) {
    const hasOptedIn = recipientAccount.assets.some(a => a.assetId === assetReference);
    return hasOptedIn ? {} : { recipient: new AlgorandASANotOptInInRecipient() };
  }

  const isDestinationNotCreated =
    BigInt(recipientAccount.balance.toString()) === 0n && amount < ALGORAND_MIN_ACCOUNT_BALANCE;
  if (hasAmountError || amount <= 0n || !isDestinationNotCreated) {
    return {};
  }

  return {
    amount: new NotEnoughBalanceBecauseDestinationNotCreated("", { minimalAmount: "0.1 ALGO" }),
  };
}

async function validateSend({
  context,
  intent,
  balances,
  fees,
  isRecipientValid,
}: {
  context: AlgorandContext;
  intent: TransactionIntent<AlgorandMemo>;
  balances: Balance[];
  fees: bigint;
  isRecipientValid: boolean;
}): Promise<ModeValidation> {
  const nativeBalance = balances.find(b => b.asset.type === "native");
  const assetReference = isAsaAsset(intent.asset) ? intent.asset.assetReference : undefined;
  const funds: SendFunds = {
    balance: nativeBalance?.value ?? 0n,
    locked: nativeBalance?.locked ?? 0n,
    fees,
    assetReference,
    tokenBalance: assetReference
      ? balances.find(b => isAsaAsset(b.asset) && b.asset.assetReference === assetReference)
      : undefined,
  };

  const amount = resolveSendAmount(intent, funds);
  const totalSpent = assetReference ? amount : amount + fees;
  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};

  if (intent.asset.type !== "native" && !assetReference) {
    errors.assetId = new AlgorandAssetIdNotSet();
  }

  const amountError = findAmountError(intent, amount, totalSpent, funds);
  if (amountError) {
    errors.amount = amountError;
  }

  if (!assetReference && amount > 0n && fees * 10n > amount) {
    warnings.feeTooHigh = new FeeTooHigh();
  }

  if (isRecipientValid) {
    Object.assign(
      errors,
      await findRecipientAccountErrors({
        context,
        recipient: intent.recipient,
        amount,
        assetReference,
        hasAmountError: !!amountError,
      }),
    );
  }

  return { errors, warnings, amount, totalSpent };
}

/**
 * Validate a transaction intent for Algorand
 * @param intent - The transaction intent
 * @param balances - Current account balances
 * @param customFees - Optional custom fees
 * @returns Validation result with errors, warnings, and amounts
 */
export async function validateIntent(
  context: AlgorandContext,
  intent: TransactionIntent<AlgorandMemo>,
  balances: Balance[],
  customFees?: FeeEstimation,
): Promise<TransactionValidation> {
  const fees = customFees?.value ?? 0n;
  const mode = (intent.type || "send") as AlgorandOperationMode;
  const recipientError = validateRecipient(intent, mode);

  let validation: ModeValidation;

  switch (mode) {
    case "send":
      validation = await validateSend({
        context,
        intent,
        balances,
        fees,
        isRecipientValid: !recipientError,
      });
      break;
    case "optIn":
      validation = await validateOptIn({ context, intent, balances, fees });
      break;
    default: {
      const unsupportedMode: never = mode;
      throw new Error(`Unsupported Algorand intent type: ${String(unsupportedMode)}`);
    }
  }

  const errors = { ...validation.errors };
  if (recipientError) {
    errors.recipient = recipientError;
  }

  if (customFees?.value === 0n) {
    errors.fees = new FeeNotLoaded();
  } else if (customFees && customFees.value < ALGORAND_MIN_FEE) {
    errors.fees = new FeeTooLow();
  }

  // Validate memo
  const memoValue = intent.memo?.type === "string" ? intent.memo.value : undefined;
  if (memoValue && !validateMemo(memoValue)) {
    errors.transaction = new AlgorandMemoExceededSizeError();
  }

  return { ...validation, errors, estimatedFees: fees };
}
