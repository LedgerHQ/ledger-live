import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies/index";
import { getAccountCurrency } from "@ledgerhq/ledger-wallet-framework/account/index";
import { formatTransactionStatus } from "@ledgerhq/ledger-wallet-framework/formatters";
import {
  fromTransactionCommonRaw,
  fromTransactionStatusRawCommon,
  toTransactionCommonRaw,
  toTransactionStatusRawCommon,
} from "@ledgerhq/ledger-wallet-framework/serialization";
import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { createDRepVoteTarget, type VoteTarget } from "./logic/voteTarget";
import type { Transaction, TransactionRaw, TransactionStatus, TransactionStatusRaw } from "./types";

/** Shows a DRep ID as the device does. A summary never throws, so an invalid ID shows as given. */
function formatDRepIdForSummary(dRepId: string): string {
  try {
    const target = createDRepVoteTarget(dRepId);
    return target.type === "drep" ? target.dRepId : dRepId;
  } catch {
    return dRepId;
  }
}

const formatVoteTarget = (target: VoteTarget | undefined): string => {
  switch (target?.type) {
    case "drep":
      return formatDRepIdForSummary(target.dRepId);
    case "abstain":
      return "ALWAYS ABSTAIN";
    case "noConfidence":
      return "ALWAYS NO CONFIDENCE";
    default:
      return "";
  }
};

export const formatTransaction = (
  { mode, amount, recipient, useAllAmount, subAccountId, voteTarget }: Transaction,
  mainAccount: Account,
): string => {
  if (mode === "claimReward") return "\n  CLAIMREWARD";
  if (mode === "voteDelegate") return `\n  VOTEDELEGATE ${formatVoteTarget(voteTarget)}`;

  const account =
    (subAccountId && (mainAccount.subAccounts || []).find(a => a.id === subAccountId)) ||
    mainAccount;
  return `
  ${mode.toUpperCase()} ${
    useAllAmount
      ? "MAX"
      : amount.isZero()
        ? ""
        : " " +
          formatCurrencyUnit(getAccountCurrency(account).units[0], amount, {
            showCode: true,
            disableRounding: true,
          })
  }${recipient ? `\nTO ${recipient}` : ""}`;
};

export const fromTransactionRaw = (tr: TransactionRaw): Transaction => {
  const common = fromTransactionCommonRaw(tr);
  return {
    ...common,
    family: tr.family,
    mode: tr.mode,
    fees: tr.fees ? new BigNumber(tr.fees) : undefined,
    memo: tr.memo,
    poolId: tr.poolId,
    protocolParams: tr.protocolParams,
    ...(tr.voteTarget && { voteTarget: tr.voteTarget }),
  };
};

export const toTransactionRaw = (t: Transaction): TransactionRaw => {
  const common = toTransactionCommonRaw(t);
  return {
    ...common,
    family: t.family,
    mode: t.mode,
    fees: t.fees?.toString() || undefined,
    memo: t.memo,
    poolId: t.poolId,
    protocolParams: t.protocolParams,
    ...(t.voteTarget && { voteTarget: t.voteTarget }),
  };
};

export const toTransactionStatusRaw = (status: TransactionStatus): TransactionStatusRaw => ({
  ...toTransactionStatusRawCommon(status),
  ...(status.deposit && { deposit: status.deposit.toString() }),
});

export const fromTransactionStatusRaw = (raw: TransactionStatusRaw): TransactionStatus => ({
  ...fromTransactionStatusRawCommon(raw),
  ...(raw.deposit !== undefined && { deposit: new BigNumber(raw.deposit) }),
});

export default {
  formatTransaction,
  fromTransactionRaw,
  toTransactionRaw,
  fromTransactionStatusRaw,
  toTransactionStatusRaw,
  formatTransactionStatus,
};
