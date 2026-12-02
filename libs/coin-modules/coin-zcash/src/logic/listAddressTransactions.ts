import type { ListOperationsOptions, Page } from "@ledgerhq/coin-module-framework/api/types";
import type { ZcashContext } from "../config";
import { fetchAddressPendingTxs, fetchAddressTxs } from "../network/explorer";
import { toUtxoTransaction, type UtxoTransaction } from "./utils/utxoTransaction";

/**
 * The transactions touching an address (ADR-064's UTXO port,
 * `listAddressTransactions`), confirmed ones by explorer page, the first page also
 * carrying the mempool ones, as the port requires.
 */
export async function listAddressTransactions(
  context: ZcashContext,
  currencyId: string,
  address: string,
  options: ListOperationsOptions,
): Promise<Page<UtxoTransaction>> {
  const config = await context.config(currencyId);
  const first = !options.cursor;
  const [page, pending] = await Promise.all([
    fetchAddressTxs(config, currencyId, address, {
      minHeight: options.minHeight,
      order: options.order ?? "desc",
      ...(options.limit === undefined ? {} : { limit: options.limit }),
      ...(options.cursor ? { token: options.cursor } : {}),
    }),
    first ? fetchAddressPendingTxs(config, currencyId, address) : Promise.resolve([]),
  ]);
  const confirmed = new Set(page.data.map(tx => tx.id));
  const items = [...pending.filter(tx => !confirmed.has(tx.id)), ...page.data].map(
    toUtxoTransaction,
  );
  return { items, next: page.token ?? undefined };
}
