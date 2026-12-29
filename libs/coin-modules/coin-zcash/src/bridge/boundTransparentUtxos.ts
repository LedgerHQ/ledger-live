import type { BitcoinOutput } from "../types/bridge";
import { ZCASH_MAX_TRANSPARENT_INPUTS } from "../constants";

/**
 * Sorts the account's synced transparent UTXOs largest-first and bounds them
 * to the device's per-PCZT input ceiling: picking the largest N maximizes the
 * amount a single send can carry (ZIP-317 prices per input, so more of the
 * account's value per spent input is strictly better) and mirrors the
 * "largest-first stays" selection strategy already used on the shielded side
 * (logic/coin-selection.ts's selectNotes).
 *
 * Shared by `resolveTransparentUtxos` (statusHelpers) and `estimateMaxSpendable`'s
 * no-transaction fallback, so "Max" can never disagree with what a real send
 * would bound its input set to -- a caller-supplied `selectedUtxos` override
 * is deliberately never passed through here (see `resolveTransparentUtxos`).
 */
export function boundTransparentUtxos(utxos: BitcoinOutput[]): BitcoinOutput[] {
  return [...utxos]
    .sort((a, b) => b.value.comparedTo(a.value))
    .slice(0, ZCASH_MAX_TRANSPARENT_INPUTS);
}
