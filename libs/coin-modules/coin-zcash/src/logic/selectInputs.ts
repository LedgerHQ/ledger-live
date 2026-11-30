import BigNumber from "bignumber.js";
import { ZCASH_MAX_TRANSPARENT_INPUTS } from "../constants";

export type UtxoCandidate = {
  txid: string;
  vout: number;
  /** Base units, decimal string. */
  value: string;
  address: string;
  height: number | null;
  replaceable: boolean;
};

/**
 * Which candidates fund a transparent-input send (ADR-064's UTXO port,
 * `selectInputs`). Zcash spends every UTXO it may, the largest first, up to the
 * device's per-PCZT input ceiling: the bridge's policy (`boundTransparentUtxos`),
 * since ZIP-317 prices a send per logical action, not per byte.
 */
export function selectInputs(candidates: UtxoCandidate[]): Array<{ txid: string; vout: number }> {
  return [...candidates]
    .sort((a, b) => new BigNumber(b.value).comparedTo(new BigNumber(a.value)))
    .slice(0, ZCASH_MAX_TRANSPARENT_INPUTS)
    .map(({ txid, vout }) => ({ txid, vout }));
}
