/**
 * Holds the member key of this instance. No method returns private key bytes, so a secure key
 * storage can implement it with keys that never leave the hardware. The composite schemes of a
 * later protocol (key agreement, decapsulation) add methods here without changing callers.
 */
export interface KeypairStore {
  /** The member key of this instance, or null when it has none. */
  current(): Promise<KeypairHandle | null>;
  /** Creates a key under `alias`; the private key never leaves the store. */
  generate(alias: string, algorithm: KeyAlgorithm): Promise<GeneratedKeypair>;
  /** The public key of `handle`, or null when the key is lost. */
  publicKey(handle: KeypairHandle): Promise<Uint8Array | null>;
  /** Signs `message` with the private key of `handle`. */
  sign(handle: KeypairHandle, message: Uint8Array): Promise<Uint8Array>;
  /** Deletes the key of `handle`. */
  delete(handle: KeypairHandle): Promise<void>;
}

/** The signature algorithms member keys use: v1 members sign with secp256k1. */
export type KeyAlgorithm = "ecdsa-secp256k1" | "ecdsa-p256" | "ml-dsa-65";

/** A key held by a keypair store: callers keep the handle, never the private key. */
export type KeypairHandle = Readonly<{ alias: string; algorithm: KeyAlgorithm }>;

/** What `KeypairStore.generate` returns. */
export type GeneratedKeypair = Readonly<{ handle: KeypairHandle; publicKey: Uint8Array }>;
