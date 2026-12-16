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
  AlgorandMemoExceededSizeError,
  FeeTooLow,
} from "../errors";
import { getAccount } from "../network";
import type { AlgorandMemo, AlgorandOperationMode } from "../types";
import { ALGORAND_MIN_ACCOUNT_BALANCE, ALGORAND_MIN_FEE, isAsaAsset } from "./common";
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

function validateOptIn(
  intent: TransactionIntent<AlgorandMemo>,
  balances: Balance[],
  fees: bigint,
): ModeValidation {
  const errors: Record<string, Error> = {};

  if (!isAsaAsset(intent.asset)) {
    errors.assetId = new Error("Asset Id is not set");
  }

  // `locked` counts every asset on chain; the ASA balances skip those with no sub-account
  const nativeBalance = balances.find(b => b.asset.type === "native");
  const spendable = (nativeBalance?.value ?? 0n) - (nativeBalance?.locked ?? 0n);

  if (spendable - ALGORAND_MIN_ACCOUNT_BALANCE < fees) {
    errors.amount = new NotEnoughBalance();
  }

  return { errors, warnings: {}, amount: 0n, totalSpent: fees };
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
  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};

  let amount = intent.amount;

  // Get native balance
  const nativeBalance = balances.find(b => b.asset.type === "native");
  const balance = nativeBalance?.value ?? 0n;
  const locked = nativeBalance?.locked ?? 0n;

  // Check for token transfer
  const intentAssetRef = isAsaAsset(intent.asset) ? intent.asset.assetReference : undefined;
  const isTokenTransfer = !!intentAssetRef;

  if (intent.asset.type !== "native" && !isTokenTransfer) {
    errors.assetId = new Error("Asset Id is not set");
  }

  let tokenBalance: Balance | undefined;

  if (isTokenTransfer) {
    tokenBalance = balances.find(
      b => isAsaAsset(b.asset) && b.asset.assetReference === intentAssetRef,
    );

    if (!tokenBalance) {
      errors.amount = new NotEnoughBalance();
    }
  }

  // Validate amount
  if (amount <= 0n && !intent.useAllAmount) {
    errors.amount = new AmountRequired();
  }

  // Handle useAllAmount
  if (intent.useAllAmount) {
    if (isTokenTransfer && tokenBalance) {
      amount = tokenBalance.value;
    } else {
      const spendable = balance - locked - fees;
      amount = spendable > 0n ? spendable : 0n;
    }
  }

  if (intent.useAllAmount && amount <= 0n) {
    errors.amount = new NotEnoughBalance();
  }

  const isNativeAmount = !isTokenTransfer && amount > 0n;
  if (isNativeAmount && fees * 10n > amount) {
    warnings.feeTooHigh = new FeeTooHigh();
  }

  // Calculate total spent
  const totalSpent = isTokenTransfer ? amount : amount + fees;

  // Check balance
  if (!errors.amount) {
    if (isTokenTransfer) {
      // Check token balance
      if (tokenBalance && amount > tokenBalance.value) {
        errors.amount = new NotEnoughBalance();
      }
      // Check native balance for fees
      if (fees > balance - locked) {
        errors.amount = new NotEnoughBalanceInParentAccount();
      }
    } else {
      // Check native balance
      const spendable = balance - locked;
      if (totalSpent > spendable) {
        errors.amount = new NotEnoughBalance();
      }
    }
  }

  // Validate recipient account (fetch once for both ASA opt-in and native minimum balance checks)
  if (isRecipientValid) {
    try {
      const config = await context.config();
      const recipientAccount = await getAccount(config, intent.recipient);

      if (isTokenTransfer) {
        // Check if recipient has opted in to the ASA token
        const hasOptedIn = recipientAccount.assets.map(a => a.assetId).includes(intentAssetRef);
        if (!hasOptedIn) {
          errors.recipient = new AlgorandASANotOptInInRecipient();
        }
      } else if (amount > 0n) {
        // Check minimum balance requirement for native transfers
        const recipientBalance = BigInt(recipientAccount.balance.toString());
        if (recipientBalance === 0n && amount < ALGORAND_MIN_ACCOUNT_BALANCE) {
          errors.amount = new NotEnoughBalanceBecauseDestinationNotCreated("", {
            minimalAmount: "0.1 ALGO",
          });
        }
      }
    } catch {
      // Handle account fetch error
      if (isTokenTransfer) {
        // If we can't fetch the account, assume it doesn't exist and hasn't opted in
        errors.recipient = new AlgorandASANotOptInInRecipient();
      } else if (amount > 0n) {
        // Account doesn't exist yet, need minimum balance for native transfer
        if (amount < ALGORAND_MIN_ACCOUNT_BALANCE) {
          errors.amount = new NotEnoughBalanceBecauseDestinationNotCreated("", {
            minimalAmount: "0.1 ALGO",
          });
        }
      }
    }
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
  // Tests and hand-built intents omit the required `type`: an absent type is a send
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
      validation = validateOptIn(intent, balances, fees);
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
