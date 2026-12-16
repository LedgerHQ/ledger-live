import legacyTransaction, {
  formatTransaction as formatLegacyTransaction,
  fromTransactionRaw as fromLegacyTransactionRaw,
} from "@ledgerhq/coin-filecoin/transaction";
import type {
  Transaction as LegacyTransaction,
  TransactionRaw as LegacyTransactionRaw,
} from "@ledgerhq/coin-filecoin/types/index";
import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies/index";
import { getAccountCurrency } from "@ledgerhq/ledger-wallet-framework/account/index";
import {
  fromTransactionCommonRaw,
  toTransactionCommonRaw,
} from "@ledgerhq/ledger-wallet-framework/serialization";
import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type {
  GenericTransaction,
  GenericTransactionRaw,
} from "../../bridge/generic-coin-framework/types";

export type FilecoinTransaction = LegacyTransaction | GenericTransaction;
export type FilecoinTransactionRaw = LegacyTransactionRaw | GenericTransactionRaw;

// The LiveConfig key picks the bridge at runtime, so both shapes reach this module: only the
// legacy bridge sets the gas fields.
export function isLegacyTransaction(t: FilecoinTransaction): t is LegacyTransaction {
  return "gasFeeCap" in t && t.gasFeeCap !== undefined;
}

function isLegacyTransactionRaw(tr: FilecoinTransactionRaw): tr is LegacyTransactionRaw {
  return "gasFeeCap" in tr && tr.gasFeeCap !== undefined;
}

export function fromTransactionRaw(tr: FilecoinTransactionRaw): FilecoinTransaction {
  if (isLegacyTransactionRaw(tr)) return fromLegacyTransactionRaw(tr);
  return {
    ...fromTransactionCommonRaw(tr),
    family: tr.family,
    fees: tr.fees ? new BigNumber(tr.fees) : null,
    ...(tr.nonce != null ? { nonce: new BigNumber(tr.nonce) } : {}),
    ...(tr.mode ? { mode: tr.mode } : {}),
    ...(tr.assetReference ? { assetReference: tr.assetReference } : {}),
    ...(tr.assetOwner ? { assetOwner: tr.assetOwner } : {}),
  };
}

export function toTransactionRaw(t: FilecoinTransaction): FilecoinTransactionRaw {
  if (isLegacyTransaction(t)) return legacyTransaction.toTransactionRaw(t);
  return {
    ...toTransactionCommonRaw(t),
    family: t.family,
    fees: t.fees ? t.fees.toString() : null,
    ...(t.nonce != null ? { nonce: t.nonce.toString() } : {}),
    ...(t.mode ? { mode: t.mode } : {}),
    ...(t.assetReference ? { assetReference: t.assetReference } : {}),
    ...(t.assetOwner ? { assetOwner: t.assetOwner } : {}),
  };
}

/* istanbul ignore next: don't test CLI text helpers */
export function formatTransaction(t: FilecoinTransaction, account: Account): string {
  if (isLegacyTransaction(t)) return formatLegacyTransaction(t, account);
  const amount = t.useAllAmount
    ? "MAX"
    : formatCurrencyUnit(getAccountCurrency(account).units[0], t.amount, {
        showCode: true,
        disableRounding: true,
      });
  return `\nSEND ${amount}\nTO ${t.recipient}`;
}

export default {
  formatTransaction,
  fromTransactionRaw,
  toTransactionRaw,
  fromTransactionStatusRaw: legacyTransaction.fromTransactionStatusRaw,
  toTransactionStatusRaw: legacyTransaction.toTransactionStatusRaw,
  formatTransactionStatus: legacyTransaction.formatTransactionStatus,
};
