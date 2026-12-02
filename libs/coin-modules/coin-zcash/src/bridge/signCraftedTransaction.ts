import { decodeCraftedTransaction } from "../logic/utils/craftedTransaction";
import { encodeSignatures } from "../logic/utils/signatures";
import type { PcztTransaction } from "@ledgerhq/live-signer-zcash";
import type { BitcoinSigner } from "../types/signer";

const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");

/**
 * The generic framework's `signer.signTransaction(path, unsigned)` for Zcash:
 * signs the crafted PCZT on the device and returns every signature as the one
 * string `combine` receives (the framework passes `[signature]`). The path is
 * unused: a PCZT carries the derivation of each input it spends.
 */
export async function signCraftedTransaction(
  signer: Pick<BitcoinSigner, "signPcztTransaction">,
  unsigned: string,
): Promise<string> {
  const { pcztTransaction } = decodeCraftedTransaction<PcztTransaction>(unsigned);
  const result = await signer.signPcztTransaction(pcztTransaction);
  return encodeSignatures({
    orchardSignatures: result.orchard.map(a => hex(a.spendAuthSig)),
    transparentSignatures: result.transparentInputSigs.map(hex),
    ironwoodSignatures: result.ironwood.map(a => hex(a.spendAuthSig)),
  }).join(",");
}
