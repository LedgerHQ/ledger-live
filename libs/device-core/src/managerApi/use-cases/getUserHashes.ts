import { sha256 as nobleSha256 } from "@noble/hashes/sha2.js";
import { utf8ToBytes } from "@noble/hashes/utils.js";

function sha256(input: string) {
  return Buffer.from(nobleSha256(utf8ToBytes(input)));
}

function userHashesPerUserId(userId: string) {
  const firmwareSalt = sha256(userId + "|firmwareSalt")
    .toString("hex")
    .slice(0, 6);
  const endpointOverrides100 = sha256(userId + "|endpoint").readUInt16BE(0) % 100;
  return {
    firmwareSalt,
    endpointOverrides100,
  };
}

let cache: { userId: string; value: { firmwareSalt: string; endpointOverrides100: number } };

export function getUserHashes(userId: string) {
  if (cache && userId === cache.userId) {
    return cache.value;
  }

  cache = {
    userId,
    value: userHashesPerUserId(userId),
  };
  return cache.value;
}
