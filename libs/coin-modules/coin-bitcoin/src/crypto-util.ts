import { sha256 as nobleSha256 } from "@noble/hashes/sha2.js";
import { ripemd160 as nobleRipemd160 } from "@noble/hashes/legacy.js";
import { utf8ToBytes } from "@noble/hashes/utils.js";

const toBytes = (data: Buffer | string) => (typeof data === "string" ? utf8ToBytes(data) : data);

export function sha256(buffer: Buffer | string) {
  return Buffer.from(nobleSha256(toBytes(buffer)));
}
export function hash256(buffer: Buffer | string) {
  return sha256(sha256(buffer));
}
export function ripemd160(buffer: Buffer | string) {
  return Buffer.from(nobleRipemd160(toBytes(buffer)));
}
export function hash160(buffer: Buffer | string) {
  return ripemd160(sha256(buffer));
}
