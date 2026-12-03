import type { KeyStore } from "../keyStore";
import type { Signer, SigningAlgorithm, SigningKeyHandle } from "../signer";

/** What `describeKeyStoreContract` runs the contract on. */
export type KeyStoreContractSetup = Readonly<{
  /** A new store for each case, holding no key under `keyAlias` nor under other aliases. */
  createKeyStore: () => KeyStore & Signer;
  /** The alias the cases generate a key under. */
  keyAlias: string;
  /** An algorithm the store generates keys for. */
  signingAlgorithm: SigningAlgorithm;
  /** Whether `signature` of `message` verifies with `publicKey`, as the algorithm defines it. */
  verifySignature: (
    publicKey: Uint8Array,
    message: Uint8Array,
    signature: Uint8Array,
  ) => boolean | Promise<boolean>;
}>;

/** The behaviour every `KeyStore & Signer` implementation shares: each one runs this suite. */
export function describeKeyStoreContract(name: string, setup: KeyStoreContractSetup): void {
  const unheldKey: SigningKeyHandle = Object.freeze({
    keyAlias: `${setup.keyAlias}-never-held`,
    signingAlgorithm: setup.signingAlgorithm,
  });

  describe(`${name} key store contract`, () => {
    let keyStore: KeyStore & Signer;

    beforeEach(() => {
      keyStore = setup.createKeyStore();
    });

    it("should give the public key of a key it generated", async () => {
      const { signingKeyHandle, publicKey } = await keyStore.generateSigningKey(
        setup.keyAlias,
        setup.signingAlgorithm,
      );

      expect(signingKeyHandle).toEqual({
        keyAlias: setup.keyAlias,
        signingAlgorithm: setup.signingAlgorithm,
      });
      await expect(keyStore.getPublicKey(signingKeyHandle)).resolves.toEqual(publicKey);
    });

    it("should sign with a key it generated so that its public key verifies the signature", async () => {
      const { signingKeyHandle, publicKey } = await keyStore.generateSigningKey(
        setup.keyAlias,
        setup.signingAlgorithm,
      );

      const signature = await keyStore.sign(signingKeyHandle, MESSAGE);

      expect(await setup.verifySignature(publicKey, MESSAGE, signature)).toBe(true);
      expect(await setup.verifySignature(publicKey, OTHER_MESSAGE, signature)).toBe(false);
    });

    it("should find no key under an alias it never held", async () => {
      await expect(keyStore.findSigningKey(unheldKey.keyAlias)).resolves.toBeNull();
    });

    it("should have no public key for a key it does not hold", async () => {
      await expect(keyStore.getPublicKey(unheldKey)).resolves.toBeNull();
    });

    it("should refuse to sign with a key it does not hold", async () => {
      await expect(keyStore.sign(unheldKey, MESSAGE)).rejects.toThrow();
    });

    it("should do nothing when deleting a key it does not hold", async () => {
      await expect(keyStore.deleteKey(unheldKey)).resolves.toBeUndefined();
    });
  });
}

// 32 bytes: the size of the digest a v1 key ring member signs.
const MESSAGE = new Uint8Array(32).fill(7);
const OTHER_MESSAGE = new Uint8Array(32).fill(8);
