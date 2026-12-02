import type { HmacSign } from "./types";

const HMAC_KEY_PARAMS: HmacKeyGenParams = { name: "HMAC", hash: "SHA-256", length: 256 };

const readSubtle = (): SubtleCrypto | undefined => globalThis.crypto.subtle;

export async function createWebCryptoSigner(
  subtle: SubtleCrypto | undefined = readSubtle(),
): Promise<HmacSign | null> {
  if (!subtle) return null;
  const key = await subtle.generateKey(HMAC_KEY_PARAMS, false, ["sign"]);
  return async message => new Uint8Array(await subtle.sign("HMAC", key, Uint8Array.from(message)));
}
