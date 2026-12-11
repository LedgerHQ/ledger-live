import { crypto } from "@ledgerhq/hw-ledger-key-ring-protocol";
import { convertLiveCredentialsToKeyPair } from "@ledgerhq/ledger-key-ring-protocol/utils";
import { KeyRingMemberKeyRecordSchema } from "@domain/entity-key-ring";
import { generateV1MemberKey } from "./memberKey";

describe("generateV1MemberKey", () => {
  it("should generate a record the slice accepts", () => {
    expect(KeyRingMemberKeyRecordSchema.safeParse(generateV1MemberKey()).success).toBe(true);
  });

  it("should generate a different key each time", () => {
    expect(generateV1MemberKey().privatekey).not.toBe(generateV1MemberKey().privatekey);
  });

  it("should generate a secp256k1 pair whose public key verifies its signatures", () => {
    const memberKey = generateV1MemberKey();
    const message = crypto.hash(new TextEncoder().encode("challenge"));

    const signature = crypto.sign(message, convertLiveCredentialsToKeyPair(memberKey));

    expect(crypto.verify(message, signature, crypto.from_hex(memberKey.pubkey))).toBe(true);
  });
});
