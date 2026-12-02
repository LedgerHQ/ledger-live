import BigNumber from "bignumber.js";
import type { AccountBridge } from "@ledgerhq/types-live";
import type { ZcashContext } from "../config";
import type { Transaction, TransactionStatus, ZcashAccount } from "../types/bridge";
import type { ZcashIntent } from "../logic/utils/intent";
import { validateIntent } from "../logic/validateIntent";
import {
  collectSelectableIronwoodNotes,
  getSpendableIronwoodBalance,
} from "../logic/utils/spendability";
import { getReservedNullifiers } from "./note-reservation";
import {
  hasShieldedKey,
  isTransparentInputTransfer,
  resolveTransparentUtxos,
} from "./statusHelpers";

function toBigIntZat(value: BigNumber): bigint {
  return value.isFinite() ? BigInt(value.integerValue().toFixed(0)) : 0n;
}

/**
 * Delegates transaction status validation to `logic/validateIntent` — the same
 * validation `api.validateIntent` runs — so the legacy bridge and the Alpaca API
 * execute one shared implementation.
 */
export const buildGetTransactionStatus =
  (
    context: ZcashContext,
  ): AccountBridge<Transaction, ZcashAccount, TransactionStatus>["getTransactionStatus"] =>
  async (account, transaction) => {
    const spendsTransparent = isTransparentInputTransfer(transaction.transferType);
    const reserved = getReservedNullifiers(account);

    const utxos = spendsTransparent
      ? resolveTransparentUtxos(account, transaction).map(u => ({
          hash: u.hash,
          outputIndex: u.outputIndex,
          value: toBigIntZat(u.value),
          address: u.address ?? "",
          derivationScope: 0,
          addressIndex: 0,
        }))
      : undefined;

    const notes = spendsTransparent ? undefined : collectSelectableIronwoodNotes(account, reserved);

    const fullTransparent = spendsTransparent
      ? (account.bitcoinResources?.utxos ?? []).reduce(
          (sum, u) => sum.plus(u.value),
          new BigNumber(0),
        )
      : new BigNumber(0);
    const spendableTotal = spendsTransparent
      ? toBigIntZat(
          transaction.selectedUtxos
            ? transaction.selectedUtxos.reduce((s, u) => s.plus(u.value), new BigNumber(0))
            : fullTransparent,
        )
      : toBigIntZat(getSpendableIronwoodBalance(account, reserved));

    const intent: ZcashIntent = {
      intentType: "transaction",
      type: "send",
      sender: account.freshAddress ?? "",
      recipient: transaction.recipient ?? "",
      amount: toBigIntZat(transaction.amount),
      asset: { type: "native" },
      useAllAmount: !!transaction.useAllAmount,
      memo: { type: "string", kind: "text", value: transaction.memo ?? "" },
      data: {
        type: "zcash",
        transferType: transaction.transferType,
        syncedHeight: account.blockHeight ?? 0,
        ...(utxos ? { utxos } : {}),
        ...(notes ? { notes } : {}),
        spendableTotal,
        shieldedKeyAvailable: hasShieldedKey(account),
        shieldedSynced: Boolean(account.privateInfo),
      },
    };

    const customFees =
      transaction.zcashFee !== undefined ? { value: toBigIntZat(transaction.zcashFee) } : undefined;
    const validation = await validateIntent(context, account.currency.id, intent, customFees);
    const errors = { ...validation.errors };
    if (
      !spendsTransparent &&
      account.privateInfo &&
      !errors.amount &&
      !transaction.selectedNotes?.length
    ) {
      errors.amount = new Error("Insufficient shielded balance");
    }

    return {
      errors,
      warnings: validation.warnings,
      estimatedFees: new BigNumber(validation.estimatedFees.toString()),
      amount: transaction.amount,
      totalSpent: new BigNumber(validation.totalSpent.toString()),
      recipientIsReadOnly: transaction.selfTransfer === true,
    };
  };
