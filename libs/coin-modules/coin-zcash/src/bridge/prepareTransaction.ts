import type BigNumber from "bignumber.js";
import type { AccountBridge } from "@ledgerhq/types-live";
import type { ZcashContext } from "../config";
import type { Transaction, ZcashAccount } from "../types/bridge";
import type { ZcashIntent } from "../logic/utils/intent";
import { planSend } from "../logic/utils/planSend";
import { collectSelectableIronwoodNotes } from "../logic/utils/spendability";
import { getReservedNullifiers } from "./note-reservation";
import { isTransparentInputTransfer, resolveTransparentUtxos } from "./statusHelpers";

// Strip any stale fee/change from a prior prepare and reset the amount so the UI
// never shows a spendable amount without a matching fee.
function resetPreparedTransaction(tx: Transaction, amount: BigNumber): Transaction {
  const { zcashFee: _fee, changeAmount: _change, ...rest } = tx;
  return { ...rest, amount, selectedNotes: [] };
}

function toBigIntZat(value: BigNumber): bigint {
  return value.isFinite() ? BigInt(value.integerValue().toFixed(0)) : 0n;
}

/**
 * Resolves fee + change (and, for shielded-input flows, the selected notes) for
 * the transaction's transfer type by delegating to `logic/utils/planSend` — the
 * same planner `api.estimateFees` and `api.craftTransaction` use.
 */
export const buildPrepareTransaction =
  (context: ZcashContext): AccountBridge<Transaction, ZcashAccount>["prepareTransaction"] =>
  async (account, transaction) => {
    const tx = transaction;
    const spendsTransparent = isTransparentInputTransfer(tx.transferType);
    const utxos = spendsTransparent
      ? resolveTransparentUtxos(account, tx).map(u => ({
          hash: u.hash,
          outputIndex: u.outputIndex,
          value: toBigIntZat(u.value),
          address: u.address ?? "",
          derivationScope: 0,
          addressIndex: 0,
        }))
      : undefined;
    const notes = spendsTransparent
      ? undefined
      : collectSelectableIronwoodNotes(account, getReservedNullifiers(account));

    const intent: ZcashIntent = {
      intentType: "transaction",
      type: "send",
      sender: account.freshAddress ?? "",
      recipient: tx.recipient ?? "",
      amount: toBigIntZat(tx.amount),
      asset: { type: "native" },
      useAllAmount: !!tx.useAllAmount,
      memo: { type: "string", kind: "text", value: tx.memo ?? "" },
      data: {
        type: "zcash",
        transferType: tx.transferType,
        syncedHeight: account.blockHeight ?? 0,
        ...(utxos ? { utxos } : {}),
        ...(notes ? { notes } : {}),
      },
    };

    const plan = await planSend(context, account.currency.id, intent);
    if (!plan.sufficient) return resetPreparedTransaction(tx, plan.amount);

    return {
      ...tx,
      amount: plan.amount,
      selectedNotes: spendsTransparent ? [] : plan.selectedNotes,
      zcashFee: plan.fee,
      changeAmount: plan.change,
    };
  };
