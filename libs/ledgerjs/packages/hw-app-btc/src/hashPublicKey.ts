import { sha256 } from "@noble/hashes/sha2.js";
import { ripemd160 } from "@noble/hashes/legacy.js";
export function hashPublicKey(buffer: Buffer): Buffer {
  return Buffer.from(ripemd160(sha256(buffer)));
}
