/**
 * The key of one encrypted data stream: where the stream lives (`id`, `path`) and how its data is
 * encrypted. Callers never see the key material: whoever implements `encrypt` and `decrypt` holds
 * it.
 */
export type EncryptionKey = Readonly<{
  /** The id of the key tree the stream belongs to. */
  id: string;
  /** The path of the stream in that key tree. */
  path: string;
  /** Encrypts `data` with the key of the stream. */
  encrypt: (data: Uint8Array) => Promise<Uint8Array>;
  /** Decrypts `data` encrypted with the key of the stream. */
  decrypt: (data: Uint8Array) => Promise<Uint8Array>;
}>;
