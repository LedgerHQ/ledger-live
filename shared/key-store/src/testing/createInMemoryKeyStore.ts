import { webcrypto } from "node:crypto";
import type { KeyHandle, KeyStore } from "../keyStore";
import type { Signer, SigningKeyHandle } from "../signer";

/**
 * A key store in memory, for tests in Node. It makes `ecdsa-p256` keys with Web Crypto, private
 * keys not extractable, and refuses the other algorithms. Its public keys are uncompressed points.
 */
export function createInMemoryKeyStore(): KeyStore & Signer {
  const heldKeys = new Map<string, HeldSigningKey>();

  function findHeldKey(signingKeyHandle: SigningKeyHandle): HeldSigningKey | null {
    const heldKey = heldKeys.get(signingKeyHandle.keyAlias);
    if (heldKey?.signingKeyHandle.signingAlgorithm !== signingKeyHandle.signingAlgorithm) {
      return null;
    }
    return heldKey;
  }

  return {
    async findSigningKey(keyAlias) {
      return heldKeys.get(keyAlias)?.signingKeyHandle ?? null;
    },
    async generateSigningKey(keyAlias, signingAlgorithm) {
      if (signingAlgorithm !== "ecdsa-p256") {
        throw new Error(
          `The in-memory key store makes ecdsa-p256 keys only, not ${signingAlgorithm}`,
        );
      }
      const keyPair = await webcrypto.subtle.generateKey(ECDSA_P256, false, ["sign", "verify"]);
      const publicKey = new Uint8Array(await webcrypto.subtle.exportKey("raw", keyPair.publicKey));
      const signingKeyHandle: SigningKeyHandle = Object.freeze({ keyAlias, signingAlgorithm });
      heldKeys.set(keyAlias, { signingKeyHandle, privateKey: keyPair.privateKey, publicKey });
      return { signingKeyHandle, publicKey: publicKey.slice() };
    },
    async getPublicKey(signingKeyHandle) {
      return findHeldKey(signingKeyHandle)?.publicKey.slice() ?? null;
    },
    async sign(signingKeyHandle, message) {
      const heldKey = findHeldKey(signingKeyHandle);
      if (!heldKey) throw new Error(`No signing key under ${signingKeyHandle.keyAlias}`);
      const signature = await webcrypto.subtle.sign(
        ECDSA_SHA256,
        heldKey.privateKey,
        new Uint8Array(message),
      );
      return new Uint8Array(signature);
    },
    async deleteKey(keyHandle: KeyHandle) {
      heldKeys.delete(keyHandle.keyAlias);
    },
  };
}

/**
 * Verifies a signature of the in-memory key store: ECDSA P-256 over SHA-256, the signature as
 * `r || s`, the public key as an uncompressed point.
 */
export async function verifyInMemorySignature(
  publicKey: Uint8Array,
  message: Uint8Array,
  signature: Uint8Array,
): Promise<boolean> {
  const verifyingKey = await webcrypto.subtle.importKey(
    "raw",
    new Uint8Array(publicKey),
    ECDSA_P256,
    false,
    ["verify"],
  );
  return webcrypto.subtle.verify(
    ECDSA_SHA256,
    verifyingKey,
    new Uint8Array(signature),
    new Uint8Array(message),
  );
}

type HeldSigningKey = Readonly<{
  signingKeyHandle: SigningKeyHandle;
  privateKey: webcrypto.CryptoKey;
  publicKey: Uint8Array;
}>;

const ECDSA_P256 = { name: "ECDSA", namedCurve: "P-256" } as const;
const ECDSA_SHA256 = { name: "ECDSA", hash: "SHA-256" } as const;
