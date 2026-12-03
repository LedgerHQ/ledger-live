import { crypto } from "@ledgerhq/hw-ledger-key-ring-protocol";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { KeyRingMemberKeyRecordSchema } from "@domain/entity-key-ring";
import { describeKeyStoreContract } from "@shared/key-store/testing";
import { createSliceKeyStore, generateV1MemberKey } from "./sliceKeyStore";

describeKeyStoreContract("v1 slice", {
  createKeyStore: () => createSliceKeyStore(() => mockKeyRingState({ memberCredentials: null })),
  keyAlias: "member",
  signingAlgorithm: "ecdsa-secp256k1",
  verifySignature: (publicKey, message, signature) => crypto.verify(message, signature, publicKey),
});

async function requireHandle(keyStore: ReturnType<typeof createSliceKeyStore>) {
  const signingKeyHandle = await keyStore.findSigningKey("member");
  if (!signingKeyHandle) throw new Error("expected a member key");
  return signingKeyHandle;
}

describe("createSliceKeyStore", () => {
  it("holds the secp256k1 member key of the slice and signs with it", async () => {
    const memberCredentials = generateV1MemberKey();
    const keyStore = createSliceKeyStore(() => mockKeyRingState({ memberCredentials }));
    const signingKeyHandle = await requireHandle(keyStore);

    const message = crypto.hash(new TextEncoder().encode("challenge"));
    const signature = await keyStore.sign(signingKeyHandle, message);
    const publicKey = await keyStore.getPublicKey(signingKeyHandle);

    expect(signingKeyHandle).toEqual({ keyAlias: "member", signingAlgorithm: "ecdsa-secp256k1" });
    expect(publicKey && crypto.to_hex(publicKey)).toBe(memberCredentials.pubkey);
    expect(publicKey && crypto.verify(message, signature, publicKey)).toBe(true);
  });

  it("has no key when the slice has none, and a null public key for its handle", async () => {
    const keyStore = createSliceKeyStore(() => mockKeyRingState({ memberCredentials: null }));
    expect(await keyStore.findSigningKey("member")).toBeNull();
    expect(
      await keyStore.getPublicKey({ keyAlias: "member", signingAlgorithm: "ecdsa-secp256k1" }),
    ).toBeNull();
  });

  it("follows the slice: a reset changes the key behind the same handle", async () => {
    let state = mockKeyRingState({ memberCredentials: generateV1MemberKey() });
    const keyStore = createSliceKeyStore(() => state);
    const signingKeyHandle = await requireHandle(keyStore);
    const before = await keyStore.getPublicKey(signingKeyHandle);
    state = mockKeyRingState({ memberCredentials: generateV1MemberKey() });
    expect(await keyStore.getPublicKey(signingKeyHandle)).not.toEqual(before);
  });

  it("generates a member key without storing it, and signs with it", async () => {
    const keyStore = createSliceKeyStore(() => mockKeyRingState({ memberCredentials: null }));
    const { signingKeyHandle, publicKey } = await keyStore.generateSigningKey(
      "member",
      "ecdsa-secp256k1",
    );
    const message = crypto.hash(new TextEncoder().encode("challenge"));

    expect(await keyStore.findSigningKey("member")).toBeNull();
    expect(await keyStore.getPublicKey(signingKeyHandle)).toEqual(publicKey);
    expect(crypto.verify(message, await keyStore.sign(signingKeyHandle, message), publicKey)).toBe(
      true,
    );
  });

  it("refuses a key v1 cannot hold", async () => {
    const keyStore = createSliceKeyStore(() => mockKeyRingState());
    await expect(keyStore.generateSigningKey("member", "ml-dsa-65")).rejects.toThrow(
      "The v1 key store only holds the ecdsa-secp256k1 member key",
    );
  });

  it("deletes nothing: the slice reset replaces the key", async () => {
    const memberCredentials = generateV1MemberKey();
    const keyStore = createSliceKeyStore(() => mockKeyRingState({ memberCredentials }));
    await keyStore.deleteKey(await requireHandle(keyStore));
    expect(keyStore.memberCredentials()).toEqual(memberCredentials);
  });
});

describe("generateV1MemberKey", () => {
  it("generates a valid, new member key each time", () => {
    const first = generateV1MemberKey();
    expect(KeyRingMemberKeyRecordSchema.safeParse(first).success).toBe(true);
    expect(generateV1MemberKey().privatekey).not.toBe(first.privatekey);
  });
});
