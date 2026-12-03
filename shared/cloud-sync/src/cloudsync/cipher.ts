import Base64 from "base64-js";
import pako from "pako";
import type { EncryptionKey } from "@shared/key-store";

/** Encrypts a document to the Cloud Sync payload and back, with one stream's key. */
export type Cipher<Data> = Readonly<{
  decrypt: (base64payload: string) => Promise<Data>;
  encrypt: (data: Data) => Promise<string>;
}>;

/** The cipher of `key`: JSON, gzip, then the key's encryption, then base64. */
export function makeCipher<Data>(key: Pick<EncryptionKey, "encrypt" | "decrypt">): Cipher<Data> {
  return {
    decrypt: async (base64payload: string): Promise<Data> => {
      const decrypted = await key.decrypt(Base64.toByteArray(base64payload));
      const decompressed = pako.inflate(decrypted);
      const json = JSON.parse(new TextDecoder().decode(decompressed));
      return json;
    },
    encrypt: async (data: Data): Promise<string> => {
      const json = JSON.stringify(data);
      const bytes = new TextEncoder().encode(json);
      const compressed = pako.deflate(bytes);
      const encrypted = await key.encrypt(compressed);
      const base64 = Base64.fromByteArray(encrypted);
      return base64;
    },
  };
}
