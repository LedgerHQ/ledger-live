const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const DIGITS: ReadonlyMap<string, number> = new Map(
  Array.from(ALPHABET, (char, index) => [char, index] as const),
);
const ZERO_CHAR = "1";

export function decodeBase58(text: string): Uint8Array | null {
  if (text.length === 0) return null;
  const littleEndian: number[] = [];
  for (const char of text) {
    const digit = DIGITS.get(char);
    if (digit === undefined) return null;
    let carry = digit;
    for (let index = 0; index < littleEndian.length; index++) {
      carry += littleEndian[index] * 58;
      littleEndian[index] = carry % 256;
      carry = Math.floor(carry / 256);
    }
    while (carry > 0) {
      littleEndian.push(carry % 256);
      carry = Math.floor(carry / 256);
    }
  }
  let leadingZeros = 0;
  while (text[leadingZeros] === ZERO_CHAR) leadingZeros++;
  const bytes = new Uint8Array(leadingZeros + littleEndian.length);
  littleEndian.forEach((byte, index) => {
    bytes[bytes.length - 1 - index] = byte;
  });
  return bytes;
}
