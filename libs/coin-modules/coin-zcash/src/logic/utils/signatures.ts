/**
 * The device answers a PCZT signing request with three lists (Orchard and
 * Ironwood `spendAuthSig`s, transparent input signatures); `CoinModuleApi.combine`
 * takes one flat `string[]`. Each entry is tagged with its pool, and the order
 * within a pool is the order the device returned it in.
 *
 * POC: this encoding is a proposal. A generic signer would have to produce it,
 * which is the part ADR-032's `signTransaction` does not describe today.
 */
export type ZcashSignatureLists = {
  orchardSignatures: string[];
  transparentSignatures: string[];
  ironwoodSignatures: string[];
};

const POOLS = {
  orchard: "orchardSignatures",
  transparent: "transparentSignatures",
  ironwood: "ironwoodSignatures",
} as const;

type Pool = keyof typeof POOLS;

const HEX = /^(?:[0-9a-f]{2})+$/i;

export function encodeSignatures(lists: ZcashSignatureLists): string[] {
  return (Object.keys(POOLS) as Pool[]).flatMap(pool =>
    lists[POOLS[pool]].map(signature => `${pool}:${signature}`),
  );
}

export function decodeSignatures(signature: string[]): ZcashSignatureLists {
  const lists: ZcashSignatureLists = {
    orchardSignatures: [],
    transparentSignatures: [],
    ironwoodSignatures: [],
  };
  // The generic framework passes the signer's one string as `[signature]`.
  for (const entry of signature.flatMap(s => s.split(",")).filter(e => e !== "")) {
    const separator = entry.indexOf(":");
    const pool = entry.slice(0, separator) as Pool;
    const value = entry.slice(separator + 1);
    if (separator < 0 || !(pool in POOLS) || !HEX.test(value)) {
      throw new Error(`malformed Zcash signature entry: ${entry.slice(0, 16)}`);
    }
    lists[POOLS[pool]].push(value);
  }
  return lists;
}
