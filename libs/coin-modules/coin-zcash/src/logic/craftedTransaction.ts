/**
 * What `craftTransaction` hands the signer: the PCZT bytes `combine` finalizes,
 * and their parsed form the device consumes. The device cannot take the hex:
 * parsing a PCZT is a native call (`parsePczt`) the signer side has no access to,
 * so the parse made at craft time travels with the bytes.
 *
 * `CraftedTransaction.transaction` is a string, so the parsed form, which holds
 * `bigint` and `Uint8Array` values, is encoded as tagged JSON.
 */
export type ZcashCraftedTransaction<Parsed = unknown> = {
  pczt: string;
  /** The signer's `PcztTransaction`; typed by the signer side, which owns that type. */
  pcztTransaction: Parsed;
};

const BIGINT = "$bigint";
const BYTES = "$bytes";

export function encodeCraftedTransaction(crafted: ZcashCraftedTransaction): string {
  return JSON.stringify(crafted, (_key, value: unknown) => {
    if (typeof value === "bigint") return { [BIGINT]: value.toString() };
    if (value instanceof Uint8Array) return { [BYTES]: Buffer.from(value).toString("hex") };
    return value;
  });
}

export function decodeCraftedTransaction<Parsed = unknown>(
  tx: string,
): ZcashCraftedTransaction<Parsed> {
  let decoded: unknown;
  try {
    decoded = JSON.parse(tx, (_key, value: unknown) => {
      if (value && typeof value === "object") {
        const tagged = value as Record<string, unknown>;
        if (typeof tagged[BIGINT] === "string") return BigInt(tagged[BIGINT]);
        if (typeof tagged[BYTES] === "string")
          return Uint8Array.from(Buffer.from(tagged[BYTES], "hex"));
      }
      return value;
    });
  } catch {
    throw new Error("the transaction is not a crafted Zcash transaction");
  }
  const crafted = decoded as Partial<ZcashCraftedTransaction<Parsed>> | null;
  if (typeof crafted?.pczt !== "string" || !crafted.pcztTransaction) {
    throw new Error("the transaction is not a crafted Zcash transaction");
  }
  return crafted as ZcashCraftedTransaction<Parsed>;
}
