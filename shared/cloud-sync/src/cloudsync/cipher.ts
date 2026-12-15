import Base64 from "base64-js";
import pako from "pako";
import type { CloudSyncKey } from "../cloud-sync-types";

/** What `CloudSyncSDK` uses to turn a document into its uploaded payload, and back. */
export type Cipher<Data> = Readonly<{
  decrypt: (base64payload: string) => Promise<Data>;
  encrypt: (data: Data) => Promise<string>;
}>;

/** Builds the cipher of one stream from its key, for the SDK or a re-encryption on rotation. */
export function makeCipher<Data>(key: CloudSyncKey): Cipher<Data> {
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
