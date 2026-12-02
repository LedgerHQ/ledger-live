import BigNumber from "bignumber.js";
import type { ZcashContext } from "../../config";
import { fetchCurrentBlock } from "../../network/explorer";
import type { SpendableNote } from "../../network/types";
import {
  configuredSwitchHeight,
  estimateMaxSpendableAmount,
  estimateMaxSpendableTransparent,
  marginalFeeAt,
  selectNotes,
  selectTransparentInputs,
} from "./coinSelection";
import { isTransparentInput, type ZcashIntent, type ZcashUtxo } from "./intent";
import { zcashNetworkOf } from "./network";

/** The priced send: what `estimateFees` reports, plus the private selection `craftTransaction` spends. */
export type ZcashSendPlan = {
  sufficient: boolean;
  fee: BigNumber;
  amount: BigNumber;
  change: BigNumber;
  marginalFee: number;
  selectedNotes: SpendableNote[];
  utxos: ZcashUtxo[];
};

/**
 * Prices the send the intent describes exactly as the bridge's
 * `prepareTransaction` does: same marginal fee rule, same transparent and note
 * selection. Shared by `estimateFees` and `craftTransaction`, so what is crafted
 * is what was priced.
 */
export async function planSend(
  context: ZcashContext,
  currencyId: string,
  intent: ZcashIntent,
): Promise<ZcashSendPlan> {
  const { data } = intent;
  const config = await context.config(currencyId);
  const { zip2009 } = config;
  const syncedHeight =
    data.syncedHeight ??
    (await (async () => {
      const block = await fetchCurrentBlock(config, currencyId);
      if (!block) throw new Error("the explorer returned no current block");
      return block.height;
    })());
  const marginalFee = marginalFeeAt(
    zcashNetworkOf(currencyId),
    syncedHeight,
    configuredSwitchHeight(zip2009),
  );
  const useAll = !!intent.useAllAmount;
  const insufficient = (amount: BigNumber): ZcashSendPlan => ({
    sufficient: false,
    fee: new BigNumber(0),
    amount,
    change: new BigNumber(0),
    marginalFee,
    selectedNotes: [],
    utxos: [],
  });

  if (isTransparentInput(data.transferType)) {
    const utxos = data.utxos ?? [];
    const values = utxos.map(u => new BigNumber(u.value.toString()));
    const amount = useAll
      ? estimateMaxSpendableTransparent(values, data.transferType, marginalFee)
      : new BigNumber(intent.amount.toString());
    const result = selectTransparentInputs(values, amount, useAll, data.transferType, marginalFee);
    if (!result) return insufficient(amount);
    // Every UTXO is spent: the bridge does no sub-selection either.
    return {
      sufficient: true,
      fee: result.fee,
      amount,
      change: result.changeAmount,
      marginalFee,
      selectedNotes: [],
      utxos,
    };
  }

  const notes = data.notes ?? [];
  const amount = useAll
    ? estimateMaxSpendableAmount(notes, data.transferType, marginalFee)
    : new BigNumber(intent.amount.toString());
  const result = amount.gt(0)
    ? selectNotes(notes, amount, data.transferType, marginalFee)
    : undefined;
  if (!result) return insufficient(amount);
  return {
    sufficient: true,
    fee: result.fee,
    amount,
    change: result.changeAmount,
    marginalFee,
    selectedNotes: result.selectedNotes,
    utxos: [],
  };
}
