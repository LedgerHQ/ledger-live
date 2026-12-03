/**
 * A key held by a key store, named by its alias in that store. Callers keep the handle, never the
 * key: what a key can do comes from the capability interface its handle belongs to, such as
 * `SigningKeyHandle` for `Signer`.
 */
export type KeyHandle = Readonly<{ keyAlias: string }>;

/**
 * Holds keys behind handles, whatever they are for. Each capability adds its own interface, so a
 * consumer asks for `KeyStore & Signer` and an implementation provides only what it supports. No
 * method returns private key bytes: an implementation can keep them in secure hardware.
 */
export interface KeyStore {
  /** Deletes the key of `keyHandle`. Deleting a key the store does not hold does nothing. */
  deleteKey(keyHandle: KeyHandle): Promise<void>;
}
