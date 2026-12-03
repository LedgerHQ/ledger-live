import type { KeyHandle } from "./keyStore";

/** The signature algorithms of signing keys: v1 key ring members sign with secp256k1. */
export type SigningAlgorithm = "ecdsa-secp256k1" | "ecdsa-p256" | "ml-dsa-65";

/** A signing key of a key store: a key pair whose private key stays in the store. */
export type SigningKeyHandle = KeyHandle & Readonly<{ signingAlgorithm: SigningAlgorithm }>;

/** What `Signer.generateSigningKey` returns. */
export type GeneratedSigningKey = Readonly<{
  signingKeyHandle: SigningKeyHandle;
  publicKey: Uint8Array;
}>;

/** The signing capability of a key store: it makes key pairs and signs with their private key. */
export interface Signer {
  /** The signing key under `keyAlias`, or null when the store holds none. */
  findSigningKey(keyAlias: string): Promise<SigningKeyHandle | null>;
  /** Makes a key pair under `keyAlias`; its private key never leaves the store. */
  generateSigningKey(
    keyAlias: string,
    signingAlgorithm: SigningAlgorithm,
  ): Promise<GeneratedSigningKey>;
  /** The public key of `signingKeyHandle`, or null when the store does not hold that key. */
  getPublicKey(signingKeyHandle: SigningKeyHandle): Promise<Uint8Array | null>;
  /**
   * Signs `message` with the private key of `signingKeyHandle`, as its algorithm defines a
   * signature. Rejects when the store does not hold that key.
   */
  sign(signingKeyHandle: SigningKeyHandle, message: Uint8Array): Promise<Uint8Array>;
}
