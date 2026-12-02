const HEX_PAIRS = /^(?:[0-9a-fA-F]{2})*$/;
const FIRST_PRINTABLE = 0x20;
const LAST_PRINTABLE = 0x7e;

export function parseHex(hex: string): Uint8Array | null {
  if (!HEX_PAIRS.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

export const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");

export const byteToHex = (byte: number): string => byte.toString(16).padStart(2, "0").toUpperCase();

export function readUintBE(bytes: Uint8Array, offset: number, length: number): number {
  let value = 0;
  for (let index = 0; index < length; index++) {
    value = value * 256 + bytes[offset + index];
  }
  return value;
}

export const isPrintableByte = (byte: number): boolean =>
  byte >= FIRST_PRINTABLE && byte <= LAST_PRINTABLE;

export const isPrintableAscii = (bytes: Uint8Array): boolean => bytes.every(isPrintableByte);

export const asciiOf = (bytes: Uint8Array): string =>
  Array.from(bytes, byte => String.fromCharCode(byte)).join("");

export function printableRuns(bytes: Uint8Array, minLength: number): string[] {
  const runs: string[] = [];
  let start = 0;
  for (let index = 0; index <= bytes.length; index++) {
    const endsRun = index === bytes.length || !isPrintableByte(bytes[index]);
    if (!endsRun) continue;
    if (index - start >= minLength) runs.push(asciiOf(bytes.subarray(start, index)));
    start = index + 1;
  }
  return runs;
}
