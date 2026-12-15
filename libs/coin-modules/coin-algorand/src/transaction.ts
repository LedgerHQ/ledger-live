import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies/index";
import { getAccountCurrency } from "@ledgerhq/ledger-wallet-framework/account/index";
import { formatTransactionStatus } from "@ledgerhq/ledger-wallet-framework/formatters";
import {
  fromTransactionCommonRaw,
  fromTransactionStatusRawCommon as fromTransactionStatusRaw,
  toTransactionCommonRaw,
  toTransactionStatusRawCommon as toTransactionStatusRaw,
} from "@ledgerhq/ledger-wallet-framework/serialization";
import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { AlgorandTransaction, AlgorandTransactionRaw } from "./types";
export const formatTransaction = (
  { mode, subAccountId, amount, recipient, fees, useAllAmount }: AlgorandTransaction,
  mainAccount: Account,
): string => {
  const account =
    (subAccountId && (mainAccount.subAccounts || []).find(a => a.id === subAccountId)) ||
    mainAccount;
  return `
    ${mode === "claimReward" ? "CLAIM REWARD" : mode === "optIn" ? "OPT_IN" : "SEND"} ${
      useAllAmount
        ? "MAX"
        : formatCurrencyUnit(getAccountCurrency(account).units[0], amount, {
            showCode: true,
            disableRounding: false,
          })
    }
    TO ${recipient}
    with fees=${
      !fees
        ? "?"
        : formatCurrencyUnit(mainAccount.currency.units[0], fees, {
            showCode: true,
            disableRounding: false,
          })
    }`;
};

const fromTransactionRaw = (tr: AlgorandTransactionRaw): AlgorandTransaction => {
  const common = fromTransactionCommonRaw(tr);
  return {
    ...common,
    family: tr.family,
    fees: tr.fees ? new BigNumber(tr.fees) : null,
    memo: tr.memo,
    mode: tr.mode,
    assetId: tr.assetId,
    ...(tr.memoType !== undefined ? { memoType: tr.memoType } : {}),
    ...(tr.memoValue !== undefined ? { memoValue: tr.memoValue } : {}),
    nonce: tr.nonce ? new BigNumber(tr.nonce) : new BigNumber(0),
    ...(tr.assetReference !== undefined ? { assetReference: tr.assetReference } : {}),
    ...(tr.assetOwner !== undefined ? { assetOwner: tr.assetOwner } : {}),
  };
};

const toTransactionRaw = (t: AlgorandTransaction): AlgorandTransactionRaw => {
  const common = toTransactionCommonRaw(t);
  return {
    ...common,
    family: t.family,
    fees: t.fees ? t.fees.toString() : null,
    memo: t.memo,
    mode: t.mode,
    assetId: t.assetId,
    ...(t.memoType !== undefined ? { memoType: t.memoType } : {}),
    ...(t.memoValue !== undefined ? { memoValue: t.memoValue } : {}),
    ...(t.nonce ? { nonce: t.nonce.toFixed() } : {}),
    ...(t.assetReference !== undefined ? { assetReference: t.assetReference } : {}),
    ...(t.assetOwner !== undefined ? { assetOwner: t.assetOwner } : {}),
  };
};

export default {
  formatTransaction,
  fromTransactionRaw,
  toTransactionRaw,
  fromTransactionStatusRaw,
  toTransactionStatusRaw,
  formatTransactionStatus,
};
