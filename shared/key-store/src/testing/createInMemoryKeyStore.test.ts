import { createInMemoryKeyStore, verifyInMemorySignature } from "./createInMemoryKeyStore";
import { describeKeyStoreContract } from "./describeKeyStoreContract";

describeKeyStoreContract("in-memory", {
  createKeyStore: createInMemoryKeyStore,
  keyAlias: "member",
  signingAlgorithm: "ecdsa-p256",
  verifySignature: verifyInMemorySignature,
});

describe("createInMemoryKeyStore", () => {
  it("should find a key it generated", async () => {
    const keyStore = createInMemoryKeyStore();
    const { signingKeyHandle } = await keyStore.generateSigningKey("member", "ecdsa-p256");

    await expect(keyStore.findSigningKey("member")).resolves.toEqual(signingKeyHandle);
  });

  it("should forget a deleted key", async () => {
    const keyStore = createInMemoryKeyStore();
    const { signingKeyHandle } = await keyStore.generateSigningKey("member", "ecdsa-p256");

    await keyStore.deleteKey(signingKeyHandle);

    await expect(keyStore.findSigningKey("member")).resolves.toBeNull();
    await expect(keyStore.sign(signingKeyHandle, new Uint8Array(32))).rejects.toThrow(
      "No signing key under member",
    );
  });

  it("should refuse an algorithm other than ecdsa-p256", async () => {
    const keyStore = createInMemoryKeyStore();

    await expect(keyStore.generateSigningKey("member", "ecdsa-secp256k1")).rejects.toThrow(
      "The in-memory key store makes ecdsa-p256 keys only, not ecdsa-secp256k1",
    );
  });
});
