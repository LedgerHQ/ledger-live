import { generateKeyPairSync } from "crypto";
import { getAddressDecoder } from "@solana/kit";

const ED25519_SPKI_PREFIX_LENGTH = 12;

export function randomAddress(): string {
  const { publicKey } = generateKeyPairSync("ed25519");
  const spki = publicKey.export({ format: "der", type: "spki" });
  return getAddressDecoder().decode(spki.subarray(ED25519_SPKI_PREFIX_LENGTH));
}
