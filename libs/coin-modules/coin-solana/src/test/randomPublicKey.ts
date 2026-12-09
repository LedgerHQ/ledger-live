import { randomBytes } from "node:crypto";
import { PublicKey } from "@solana/web3.js";

export function randomPublicKey(): PublicKey {
  let candidate = new PublicKey(randomBytes(32));
  while (!PublicKey.isOnCurve(candidate.toBytes())) {
    candidate = new PublicKey(randomBytes(32));
  }
  return candidate;
}
