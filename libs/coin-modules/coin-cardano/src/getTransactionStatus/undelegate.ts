import BigNumber from "bignumber.js";
import { buildTransaction } from "../buildTransaction";
import { CardanoNotEnoughFunds, CardanoVoteDelegationRequired } from "../errors";
import { isVoteRequiredToUndelegate } from "../logic/undelegationPreparation";
import type { CardanoAccount, CardanoResources, Transaction, TransactionStatus } from "../types";
import { isRecoverableBuildError } from "./buildErrors";

export async function getUndelegateTransactionStatus(
  account: CardanoAccount,
  transaction: Transaction,
): Promise<TransactionStatus> {
  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};

  const cardanoResources = account.cardanoResources as CardanoResources;

  const estimatedFees = transaction.fees || new BigNumber(0);

  if (!cardanoResources.delegation?.status) {
    throw new Error("StakeKey is not registered");
  }

  if (account.balance.eq(0)) {
    throw new CardanoNotEnoughFunds();
  }

  if (isVoteRequiredToUndelegate(account)) {
    return {
      errors: { amount: new CardanoVoteDelegationRequired() },
      warnings,
      estimatedFees: new BigNumber(0),
      amount: new BigNumber(0),
      totalSpent: new BigNumber(0),
    };
  }

  try {
    await buildTransaction(account, transaction);
  } catch (e: unknown) {
    if (isRecoverableBuildError(e)) {
      errors.amount = new CardanoNotEnoughFunds();
    } else {
      throw e;
    }
  }

  return {
    errors,
    warnings,
    estimatedFees,
    amount: new BigNumber(0),
    totalSpent: estimatedFees,
  };
}
