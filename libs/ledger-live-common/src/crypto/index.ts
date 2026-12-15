import { sha256 as nobleSha256 } from "@noble/hashes/sha2.js";

export function sha256(buffer: Buffer | string) {
  return Buffer.from(nobleSha256(typeof buffer === "string" ? Buffer.from(buffer) : buffer));
}
