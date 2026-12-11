import {
  KeyRingMemberIdSchema,
  KeyRingMemberKeyRecordSchema,
  KeyRingStateSchema,
  KeyRingTreeRecordSchema,
} from "./schema";
import { mockKeyRingMemberKeyRecord, mockKeyRingTreeRecord } from "./schema.mock";

describe("KeyRingMemberIdSchema", () => {
  it("accepts the public key of a member", () => {
    const pubkey = mockKeyRingMemberKeyRecord().pubkey;

    expect(KeyRingMemberIdSchema.parse(pubkey)).toBe(pubkey);
  });

  it("rejects a value that is not a string", () => {
    expect(KeyRingMemberIdSchema.safeParse(42).success).toBe(false);
  });
});

describe("KeyRingMemberKeyRecordSchema", () => {
  it("accepts a lowercase hex key pair", () => {
    expect(KeyRingMemberKeyRecordSchema.safeParse(mockKeyRingMemberKeyRecord()).success).toBe(true);
  });

  it.each([
    ["a short public key", { pubkey: "02ab" }, "pubkey"],
    ["an uppercase private key", { privatekey: "B".repeat(64) }, "privatekey"],
    ["a non hex private key", { privatekey: "z".repeat(64) }, "privatekey"],
  ])("rejects %s", (_label, overrides, rejectedField) => {
    const record = { ...mockKeyRingMemberKeyRecord(), ...overrides };

    const result = KeyRingMemberKeyRecordSchema.safeParse(record);

    expect(result.error?.issues.map(issue => issue.path)).toEqual([[rejectedField]]);
  });

  it("rejects an unknown field", () => {
    const record = { ...mockKeyRingMemberKeyRecord(), extra: true };

    const result = KeyRingMemberKeyRecordSchema.safeParse(record);

    expect(result.error?.issues).toMatchObject([{ code: "unrecognized_keys", keys: ["extra"] }]);
  });
});

describe("KeyRingTreeRecordSchema", () => {
  it("accepts a key tree record", () => {
    expect(KeyRingTreeRecordSchema.safeParse(mockKeyRingTreeRecord()).success).toBe(true);
  });

  it("rejects a record without a root id", () => {
    const { rootId: _rootId, ...withoutRootId } = mockKeyRingTreeRecord();

    const result = KeyRingTreeRecordSchema.safeParse(withoutRootId);

    expect(result.error?.issues.map(issue => issue.path)).toEqual([["rootId"]]);
  });
});

describe("KeyRingStateSchema", () => {
  it("keeps the field names and the JSON Ledger Sync v1 persists", () => {
    const persistedByV1 = JSON.stringify({
      trustchain: {
        rootId: "root-id",
        walletSyncEncryptionKey: "encryption-key",
        applicationPath: "m/0'/16'/0'",
      },
      memberCredentials: {
        pubkey: `02${"a".repeat(64)}`,
        privatekey: "b".repeat(64),
      },
    });

    const parsed = KeyRingStateSchema.parse(JSON.parse(persistedByV1));

    expect(JSON.stringify(parsed)).toBe(persistedByV1);
  });

  it("accepts the empty state", () => {
    const empty = { trustchain: null, memberCredentials: null };
    expect(KeyRingStateSchema.parse(empty)).toEqual(empty);
  });
});
