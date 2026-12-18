import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, concatBytes, utf8ToBytes } from "@noble/hashes/utils.js";

type TransactionHashInput = {
  from: string;
  to: string;
  amount: bigint;
  fee: bigint;
  memo: bigint;
  created_at_time: bigint;
};

const MAJOR_TYPE = { unsignedInt: 0, textString: 3, map: 5 } as const;
type MajorType = (typeof MAJOR_TYPE)[keyof typeof MAJOR_TYPE];

const MAX_INLINE_ARGUMENT = 23n;
const MAX_UINT64 = 0xffffffffffffffffn;
const HEAD_ARGUMENT_SIZES = [
  { max: 0xffn, additionalInfo: 24, byteLength: 1 },
  { max: 0xffffn, additionalInfo: 25, byteLength: 2 },
  { max: 0xffffffffn, additionalInfo: 26, byteLength: 4 },
  { max: MAX_UINT64, additionalInfo: 27, byteLength: 8 },
] as const;

// Canonical CBOR requires the shortest head: https://www.rfc-editor.org/rfc/rfc8949#section-4.2.1
function encodeHead(majorType: MajorType, argument: bigint): Uint8Array {
  const initialByte = majorType << 5;
  if (argument <= MAX_INLINE_ARGUMENT) return Uint8Array.of(initialByte | Number(argument));

  const size = HEAD_ARGUMENT_SIZES.find(({ max }) => argument <= max);
  if (!size) throw new RangeError(`CBOR head argument exceeds u64: ${argument}`);

  const { additionalInfo, byteLength } = size;
  const head = new Uint8Array(1 + byteLength);
  head[0] = initialByte | additionalInfo;
  let remaining = argument;
  for (let index = byteLength; index > 0; index--) {
    head[index] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }
  return head;
}

function encodeUint64(value: bigint): Uint8Array {
  if (value < 0n) throw new RangeError(`CBOR unsigned integer is negative: ${value}`);
  return encodeHead(MAJOR_TYPE.unsignedInt, value);
}

function encodeText(value: string): Uint8Array {
  const bytes = utf8ToBytes(value);
  return concatBytes(encodeHead(MAJOR_TYPE.textString, BigInt(bytes.length)), bytes);
}

function encodeMap(entries: [key: number, value: Uint8Array][]): Uint8Array {
  const entriesInCanonicalKeyOrder = [...entries].sort(([keyA], [keyB]) => keyA - keyB);
  return concatBytes(
    encodeHead(MAJOR_TYPE.map, BigInt(entries.length)),
    ...entriesInCanonicalKeyOrder.flatMap(([key, value]) => [encodeUint64(BigInt(key)), value]),
  );
}

// Reproduces the ICP ledger transaction request encoding. The resulting hash is the on-chain
// transaction identity, so the byte layout must not change.
function serializeTransaction({
  from,
  to,
  amount,
  fee,
  memo,
  created_at_time,
}: TransactionHashInput): Uint8Array {
  const operation = encodeMap([
    [0, encodeText(from)],
    [1, encodeText(to)],
    [2, encodeMap([[0, encodeUint64(amount)]])],
    [3, encodeMap([[0, encodeUint64(fee)]])],
  ]);
  return encodeMap([
    [0, encodeMap([[2, operation]])],
    [1, encodeUint64(memo)],
    [2, encodeMap([[0, encodeUint64(created_at_time)]])],
  ]);
}

export function hashTransaction(input: TransactionHashInput): string {
  return bytesToHex(sha256(serializeTransaction(input)));
}
