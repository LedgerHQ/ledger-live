import { FeeNotLoaded } from "@ledgerhq/ledger-wallet-framework/errors";
import BigNumber from "bignumber.js";
import { buildTransaction } from "../buildTransaction";
import {
  CardanoNotEnoughFunds,
  CardanoStakeKeyDepositError,
  CardanoVoteDelegationUnchanged,
} from "../errors";
import { isVoteAlreadyInForce } from "../logic/voteDelegationEffect";
import { normalizeVoteTarget, type VoteTarget } from "../logic/voteTarget";
import type { CardanoAccount, Transaction, TransactionStatus } from "../types";
import { isRecoverableBuildError } from "./buildErrors";

const isNotEnoughAda = (e: unknown): boolean =>
  e instanceof Error && e.message.toLowerCase().includes("not enough ada");

async function buildVoteTransaction(
  account: CardanoAccount,
  transaction: Transaction,
  deposit: BigNumber,
): Promise<{ fees: BigNumber; error?: never } | { fees?: never; error: Error }> {
  try {
    const typhonTx = await buildTransaction(account, transaction);
    return { fees: typhonTx.getFee() };
  } catch (e: unknown) {
    if (!isRecoverableBuildError(e)) throw e;
    const error =
      deposit.gt(0) && isNotEnoughAda(e)
        ? new CardanoStakeKeyDepositError("", { depositAmount: deposit.div(1e6).toString() })
        : new CardanoNotEnoughFunds();
    return { error };
  }
}

export async function getVoteDelegateTransactionStatus(
  account: CardanoAccount,
  transaction: Transaction,
): Promise<TransactionStatus> {
  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};
  const { delegation } = account.cardanoResources;
  const protocolParams = transaction.protocolParams ?? account.cardanoResources.protocolParams;

  const deposit = delegation?.status
    ? new BigNumber(0)
    : new BigNumber(protocolParams.stakeKeyDeposit);
  let estimatedFees = transaction.fees ?? new BigNumber(0);

  let target: VoteTarget | undefined;
  try {
    target = normalizeVoteTarget(transaction.voteTarget);
  } catch (e) {
    errors.voteTarget = e as Error;
  }

  if (!transaction.fees) {
    errors.fees = new FeeNotLoaded();
  }

  if (target) {
    if (isVoteAlreadyInForce(account, target)) {
      warnings.voteTarget = new CardanoVoteDelegationUnchanged();
    }

    const built = await buildVoteTransaction(account, transaction, deposit);
    if (built.error) errors.amount = built.error;
    else estimatedFees = built.fees;
  }

  return {
    errors,
    warnings,
    estimatedFees,
    amount: new BigNumber(0),
    totalSpent: estimatedFees.plus(deposit),
    ...(deposit.gt(0) && { deposit }),
  };
}
