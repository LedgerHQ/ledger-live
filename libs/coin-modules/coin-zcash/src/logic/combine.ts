import type { ZcashContext } from "../config";
import { zainoEndpoint } from "../constants";
import { getZCashClient } from "./utils/engineClient";
import type { FinalizeTransactionResult } from "../network/types";
import { decodeCraftedTransaction } from "./utils/craftedTransaction";
import { decodeSignatures } from "./utils/signatures";

/**
 * Injects device signatures into the PCZT and extracts the final signed
 * transaction (finalizeTransaction) -- V5 for an Orchard/transparent send, V6
 * for an Ironwood one. `finalizeTransaction` strips the sighash_type byte from
 * transparent sigs internally -- signatures are passed as-is.
 *
 * `ironwoodSignatures` is omitted rather than passed empty when the device
 * signed no Ironwood action: zcash-utils length-checks each pool's list against
 * the PCZT, so an empty list for a pool the PCZT does not spend fails closed.
 */
export async function finalizePczt(
  context: ZcashContext,
  currencyId: string,
  args: {
    pczt: string;
    orchardSignatures: string[];
    transparentSignatures: string[];
    ironwoodSignatures?: string[];
  },
): Promise<FinalizeTransactionResult> {
  const { zaino } = await context.config(currencyId);
  const client = await getZCashClient(zainoEndpoint(zaino.url, currencyId));

  if (!client.finalizeTransaction) {
    throw new Error("Shielded Zcash transactions are not supported in this environment");
  }

  return client.finalizeTransaction(args);
}

/**
 * `CoinModuleApi.combine`: finalizes the PCZT the crafted transaction carries
 * (`craftedTransaction.ts`) with the device signatures, given as the pool-tagged
 * list the signer adapter produces (`signatures.ts`). Returns the signed hex.
 */
export async function combine(
  context: ZcashContext,
  currencyId: string,
  tx: string,
  signature: string[],
): Promise<string> {
  const { pczt } = decodeCraftedTransaction(tx);
  const { ironwoodSignatures, ...lists } = decodeSignatures(signature);
  const { txHex } = await finalizePczt(context, currencyId, {
    pczt,
    ...lists,
    ...(ironwoodSignatures.length > 0 ? { ironwoodSignatures } : {}),
  });
  return txHex;
}
