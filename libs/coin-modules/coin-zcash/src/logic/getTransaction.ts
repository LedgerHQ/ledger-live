import type { ZcashContext } from "../config";
import { fetchTx } from "../network/explorer";
import { toUtxoTransaction, type UtxoTransaction } from "./utils/utxoTransaction";

/** A transaction by id, whatever address it touches (ADR-064's UTXO port, `getTransaction`). */
export async function getTransaction(
  context: ZcashContext,
  currencyId: string,
  txid: string,
): Promise<Pick<UtxoTransaction, "id" | "fees" | "inputs" | "outputs">> {
  const { id, fees, inputs, outputs } = toUtxoTransaction(
    await fetchTx(await context.config(currencyId), currencyId, txid),
  );
  return { id, fees, inputs, outputs };
}
