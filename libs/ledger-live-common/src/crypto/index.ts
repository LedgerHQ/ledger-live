import { sha256 as nobleSha256 } from "@noble/hashes/sha2.js";
import { utf8ToBytes } from "@noble/hashes/utils.js";

export function sha256(buffer: Buffer | string) {
  return Buffer.from(nobleSha256(typeof buffer === "string" ? utf8ToBytes(buffer) : buffer));
}
