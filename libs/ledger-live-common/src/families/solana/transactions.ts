import type { AnyAccountId } from "@ledgerhq/types-live";
import type { TransferFee } from "../../bridge/generic-coin-framework/types";
import type { Transaction } from "./types";
import type BigNumber from "bignumber.js";
import { createStakeAccountSeed } from "@ledgerhq/coin-solana/stakeAccountSeed";

export const STAKE_ACCOUNT_MEMO_TYPE = "STAKE_ACCOUNT";

export function createStakeAccountTransaction(voteAccAddr: string, amount?: BigNumber) {
  return {
    mode: "stake" as const,
    recipient: voteAccAddr,
    familySpecificData: { stakeAccountSeed: createStakeAccountSeed() },
    ...(amount ? { amount } : {}),
  };
}

export function delegateTransaction(stakeAccAddr: string, voteAccAddr: string) {
  return {
    mode: "delegate" as const,
    recipient: voteAccAddr,
    memoType: STAKE_ACCOUNT_MEMO_TYPE,
    memoValue: stakeAccAddr,
  };
}

export function undelegateTransaction(stakeAccAddr: string) {
  return {
    mode: "undelegate" as const,
    recipient: stakeAccAddr,
  };
}

export function withdrawTransaction(stakeAccAddr: string, amount: BigNumber) {
  return {
    mode: "unstake" as const,
    recipient: stakeAccAddr,
    amount,
  };
}

export function optInTransaction(subAccountId: AnyAccountId) {
  return { mode: "opt-in" as const, subAccountId };
}

export function approveTransaction(
  subAccountId: AnyAccountId,
  delegate: string,
  amount?: BigNumber,
) {
  return {
    mode: "approve" as const,
    subAccountId,
    recipient: delegate,
    ...(amount ? { amount } : {}),
  };
}

export function revokeTransaction(subAccountId: AnyAccountId) {
  return { mode: "revoke" as const, subAccountId };
}

export function splitStakeTransaction(stakeAccAddr: string, amount: BigNumber) {
  return {
    mode: "split" as const,
    familySpecificData: { stakeAccountSeed: createStakeAccountSeed() },
    recipient: stakeAccAddr,
    memoType: STAKE_ACCOUNT_MEMO_TYPE,
    memoValue: stakeAccAddr,
    amount,
  };
}

export const TEXT_MEMO_TYPE = "TEXT";

export function getTransactionStakeAccount({
  mode,
  recipient,
  memoValue,
}: Pick<Transaction, "mode" | "recipient" | "memoValue">): string | undefined {
  if (mode === "delegate") return memoValue ?? undefined;
  return mode === "undelegate" || mode === "unstake" || mode === "split" ? recipient : undefined;
}

/** Crafting adds the rent to a typed amount, and carves it out of a send-max one. */
export function getStakeCreationDeposit({
  amount,
  stakeAccountRent,
  useAllAmount,
}: {
  amount: BigNumber;
  stakeAccountRent?: BigNumber;
  useAllAmount?: boolean;
}): BigNumber {
  return useAllAmount ? amount : amount.plus(stakeAccountRent ?? 0);
}

export function getTransactionValidator({
  mode,
  recipient,
}: Pick<Transaction, "mode" | "recipient">): string | undefined {
  return mode === "stake" || mode === "delegate" ? recipient : undefined;
}

export function isTransferTransaction({ mode }: Transaction): boolean {
  return mode === undefined || mode === "send";
}

export function isTokenTransferTransaction(transaction: Transaction): boolean {
  return isTransferTransaction(transaction) && Boolean(transaction.subAccountId);
}

/** Delegating reuses the memo to carry the stake account, which is not a user memo. */
export function getTransactionMemo({ memoType, memoValue }: Transaction): string {
  return memoType === TEXT_MEMO_TYPE ? (memoValue ?? "") : "";
}

export function setTransactionMemo(memo: string) {
  return { memoType: TEXT_MEMO_TYPE, memoValue: memo };
}

export function getTransactionTransferFee({ transferFee }: Transaction): TransferFee | undefined {
  return transferFee;
}
