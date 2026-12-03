import { sha256 } from "@noble/hashes/sha2";

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const FINGERPRINT_BYTES = 10;
const COMPRESSED_KEY_BYTES = 33;
const UNCOMPRESSED_KEY_BYTES = 65;

function hexToBytes(hex: string): Uint8Array | undefined {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) return undefined;
  return Uint8Array.from(hex.match(/../g) ?? [], byte => Number.parseInt(byte, 16));
}

function compressKey(key: Uint8Array): Uint8Array | undefined {
  const [prefix] = key;
  if (key.length === COMPRESSED_KEY_BYTES && (prefix === 2 || prefix === 3)) return key;
  if (key.length !== UNCOMPRESSED_KEY_BYTES || prefix !== 4) return undefined;
  const yIsOdd = (key[UNCOMPRESSED_KEY_BYTES - 1] ?? 0) % 2 === 1;
  return Uint8Array.of(yIsOdd ? 3 : 2, ...key.subarray(1, COMPRESSED_KEY_BYTES));
}

function encodeBase58(bytes: Uint8Array): string {
  let value = bytes.reduce((sum, byte) => sum * 256n + BigInt(byte), 0n);
  let encoded = "";
  while (value > 0n) {
    encoded = BASE58_ALPHABET[Number(value % 58n)] + encoded;
    value /= 58n;
  }
  const leadingZeros = bytes.findIndex(byte => byte !== 0);
  return "1".repeat(leadingZeros === -1 ? bytes.length : leadingZeros) + encoded;
}

export function agentPublicKeyFingerprint(agentPubkey: string): string | undefined {
  const bytes = hexToBytes(agentPubkey);
  const compressedKey = bytes && compressKey(bytes);
  if (!compressedKey) return undefined;
  const fingerprint = encodeBase58(sha256(compressedKey).subarray(0, FINGERPRINT_BYTES));
  return fingerprint.match(/.{1,4}/g)?.join(" ");
}
