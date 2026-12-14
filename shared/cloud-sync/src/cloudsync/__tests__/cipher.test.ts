import pako from "pako";
import { makeCipher } from "../cipher";
import type { CloudSyncKey } from "../../cloud-sync-types";

function makeReversingKey(): CloudSyncKey {
  return {
    rootId: "root",
    path: "0'/16'/0'",
    encrypt: jest.fn(async (data: Uint8Array) => Uint8Array.from(data).reverse()),
    decrypt: jest.fn(async (data: Uint8Array) => Uint8Array.from(data).reverse()),
  };
}

describe(makeCipher.name, () => {
  const data = { foo: [{ bar: "baz" }, 4], emojis: "🚀", number: 42 };

  it("should round-trip the data through the key", async () => {
    const cipher = makeCipher(makeReversingKey());
    const encrypted = await cipher.encrypt(data);
    const decrypted = await cipher.decrypt(encrypted);
    expect(decrypted).toEqual(data);
  });

  it("should encrypt the gzipped JSON with the key", async () => {
    const key = makeReversingKey();

    await makeCipher(key).encrypt(data);

    expect(key.encrypt).toHaveBeenCalledWith(
      pako.deflate(new TextEncoder().encode(JSON.stringify(data))),
    );
  });
});
