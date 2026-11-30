/**
 * The transparent outpoints a signed Zcash transaction spends, read from its
 * bytes. V5 (ZIP-225) and V6 (ZIP-229) share the same layout up to the end of
 * the transparent bundle: a 20-byte header (version, version group, branch id,
 * lock time, expiry height), then Bitcoin-encoded inputs.
 *
 * Lets `broadcast` run the double-spend guard from the transaction alone, where
 * the bridge reads the outpoints off the operation its signing produced.
 */
export type Outpoint = { hash: string; outputIndex: number };

const VERSION_GROUPS: Record<number, number> = {
  5: 0x26a7270a,
  6: 0xd884b698,
};

const COINBASE_INDEX = 0xffffffff;

export function transparentOutpoints(txHex: string): Outpoint[] {
  const bytes = Buffer.from(txHex, "hex");
  if (bytes.length * 2 !== txHex.length) throw new Error("the transaction is not hex");

  let offset = 0;
  const need = (n: number) => {
    if (offset + n > bytes.length) throw new Error("the transaction is truncated");
  };
  const u32 = () => {
    need(4);
    const value = bytes.readUInt32LE(offset);
    offset += 4;
    return value;
  };
  const compactSize = () => {
    need(1);
    const first = bytes[offset++];
    if (first < 0xfd) return first;
    if (first === 0xfd) {
      need(2);
      const value = bytes.readUInt16LE(offset);
      offset += 2;
      return value;
    }
    if (first === 0xfe) return u32();
    throw new Error("input count out of range");
  };

  const header = u32();
  const version = header & 0x7fffffff;
  const overwintered = header >>> 31 === 1;
  const versionGroup = u32();
  if (!overwintered || VERSION_GROUPS[version] !== versionGroup) {
    throw new Error(`unsupported transaction version ${version}`);
  }
  need(12);
  offset += 12; // branch id, lock time, expiry height

  const count = compactSize();
  const outpoints: Outpoint[] = [];
  for (let i = 0; i < count; i++) {
    need(36);
    const hash = Buffer.from(bytes.subarray(offset, offset + 32))
      .reverse()
      .toString("hex");
    offset += 32;
    const outputIndex = u32();
    const scriptLength = compactSize();
    need(scriptLength + 4);
    offset += scriptLength + 4; // scriptSig, sequence
    const coinbase = outputIndex === COINBASE_INDEX && /^0+$/.test(hash);
    if (!coinbase) outpoints.push({ hash, outputIndex });
  }
  return outpoints;
}
