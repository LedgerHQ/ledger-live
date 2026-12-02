import BigNumber from "bignumber.js";
import { NotEnoughBalance } from "@ledgerhq/ledger-wallet-framework/errors";
import type {
  FeeEstimation,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/types";
import type { ZcashContext } from "../config";
import { ZcashAmountBelowDustThreshold, ZcashSendTooLarge } from "../types/errors";
import { zip317MinimumFee } from "./utils/coinSelection";
import { isTransparentInput, type ZcashIntent } from "./utils/intent";
import { planSend } from "./utils/planSend";
import {
  computeMemoError,
  computeRecipientError,
  isTransparentOutputDust,
} from "./utils/sendChecks";

const sum = (values: BigNumber[]) => values.reduce((total, v) => total.plus(v), new BigNumber(0));
const toBigInt = (value: BigNumber) => BigInt(value.toFixed(0));

/**
 * The errors of the send the intent describes, as the bridge's
 * `getTransactionStatus` reports them, under the same keys:
 *
 * - `transaction`: a memo over the ZIP-302 size.
 * - `recipient`: missing, invalid, a Sapling address, or a shielded address the
 *   account cannot pay without its UFVK.
 * - `amount`: not positive, unaffordable (`NotEnoughBalance`, or the shielded
 *   messages the bridge uses), too large for one transaction under the device
 *   bound (`ZcashSendTooLarge`), or a transparent output below the dust floor.
 * - `account`: a shielded-input send on an account with no shielded sync state.
 *
 * The fee is the caller's (the estimate the flow already holds, as the bridge
 * reads `transaction.zcashFee`), else the plan's, else the ZIP-317 minimum.
 */
export async function validateIntent(
  context: ZcashContext,
  currencyId: string,
  intent: ZcashIntent,
  customFees?: FeeEstimation,
): Promise<TransactionValidation> {
  const { data } = intent;
  const { name: currencyName } = await context.config(currencyId);
  const errors: Record<string, Error> = {};
  const amount = new BigNumber(intent.amount.toString());
  const useAll = !!intent.useAllAmount;

  const memoError = computeMemoError(
    intent.memo?.type === "string" ? intent.memo.value : undefined,
  );
  if (memoError) errors.transaction = memoError;

  if (!isTransparentInput(data.transferType) && !data.shieldedSynced) {
    errors.account = new Error("Shielded sync not complete");
    return {
      errors,
      warnings: {},
      estimatedFees: 0n,
      amount: intent.amount,
      totalSpent: intent.amount,
    };
  }

  const plan = await planSend(context, currencyId, intent);
  const fee =
    customFees?.value !== undefined
      ? new BigNumber(customFees.value.toString())
      : plan.sufficient
        ? plan.fee
        : new BigNumber(zip317MinimumFee(plan.marginalFee));
  const totalSpent = amount.plus(fee);

  const recipientError = computeRecipientError(
    intent.recipient,
    currencyName,
    !!data.shieldedKeyAvailable,
    currencyId,
  );
  if (recipientError) errors.recipient = recipientError;

  const bounded = isTransparentInput(data.transferType)
    ? sum((data.utxos ?? []).map(u => new BigNumber(u.value.toString())))
    : sum((data.notes ?? []).map(n => n.amount));
  const full = new BigNumber((data.spendableTotal ?? 0n).toString());
  const tooLargeForOneSend = totalSpent.gt(bounded) && totalSpent.lte(full) && full.gt(bounded);
  const paysTransparent =
    data.transferType === "transparent" || data.transferType === "shielded-to-transparent";

  if (isTransparentInput(data.transferType)) {
    if (amount.lte(0) && !useAll) {
      errors.amount = new Error("Amount must be positive");
    } else if (totalSpent.gt(bounded)) {
      errors.amount = tooLargeForOneSend ? new ZcashSendTooLarge() : new NotEnoughBalance();
    } else if (paysTransparent && isTransparentOutputDust(amount)) {
      errors.amount = new ZcashAmountBelowDustThreshold();
    }
  } else if (tooLargeForOneSend) {
    errors.amount = new ZcashSendTooLarge();
  } else if (amount.lte(0) && !useAll) {
    errors.amount = new Error("Amount must be positive");
  } else if (totalSpent.gt(bounded) || totalSpent.gt(full) || (!customFees && !plan.sufficient)) {
    errors.amount = new Error("Insufficient shielded balance");
  } else if (!customFees && sum(plan.selectedNotes.map(n => n.amount)).lt(totalSpent)) {
    errors.amount = new Error("Selected notes do not cover amount + fee");
  } else if (paysTransparent && isTransparentOutputDust(amount)) {
    errors.amount = new ZcashAmountBelowDustThreshold();
  }

  return {
    errors,
    warnings: {},
    estimatedFees: toBigInt(fee),
    amount: intent.amount,
    totalSpent: toBigInt(totalSpent),
  };
}
