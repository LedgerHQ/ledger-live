import { FeeNotLoaded } from "@ledgerhq/ledger-wallet-framework/errors";
import BigNumber from "bignumber.js";
import { buildTransaction } from "../buildTransaction";
import {
  CardanoClaimChangeTooLow,
  CardanoNotEnoughFunds,
  CardanoVoteDelegationUnknown,
} from "../errors";
import { getClaimRewardError } from "../logic/claimReward";
import { getVoteDelegationEffect } from "../logic/voteDelegationEffect";
import type { CardanoAccount, Transaction, TransactionStatus } from "../types";
import { isRecoverableBuildError } from "./buildErrors";

async function buildClaim(
  account: CardanoAccount,
  transaction: Transaction,
): Promise<{ fees: BigNumber; error?: Error }> {
  const noFees = new BigNumber(0);
  const claimError = getClaimRewardError(account);
  if (claimError) return { fees: noFees, error: claimError };

  try {
    const typhonTx = await buildTransaction(account, transaction);
    return { fees: typhonTx.getFee() };
  } catch (e: unknown) {
    if (e instanceof CardanoClaimChangeTooLow || e instanceof CardanoNotEnoughFunds) {
      return { fees: noFees, error: e };
    }
    if (isRecoverableBuildError(e)) return { fees: noFees, error: new CardanoNotEnoughFunds() };
    throw e;
  }
}

export async function getClaimRewardTransactionStatus(
  account: CardanoAccount,
  transaction: Transaction,
): Promise<TransactionStatus> {
  const { fees, error } = await buildClaim(account, transaction);
  const mayBeRejected = !error && getVoteDelegationEffect(account) === "unknown";

  return {
    errors: {
      ...(!transaction.fees && { fees: new FeeNotLoaded() }),
      ...(error && { amount: error }),
    },
    warnings: {
      ...(mayBeRejected && { voteDelegation: new CardanoVoteDelegationUnknown() }),
    },
    estimatedFees: fees,
    amount: new BigNumber(0),
    totalSpent: fees,
  };
}
