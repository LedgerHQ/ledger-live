/**
 * Zcash accounts have no sequence. The generic signer asks for one when the
 * intent carries none, so the answer is a constant the crafting ignores.
 */
export async function getNextSequence(): Promise<bigint> {
  return 0n;
}
