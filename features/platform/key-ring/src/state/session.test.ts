import { KeyRingMemberIdSchema, KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { mockKeyRingMemberKeyRecord } from "@domain/entity-key-ring/schema.mock";
import { KeyRingMemberRemovedError, keyRingErrorForDisplay } from "../errors";
import {
  assertKeyRingMember,
  hasKeyRingMemberKey,
  isCurrentKeyRingMember,
  isSameKeyRingMember,
  isSameKeyRingTree,
  selectKeyRingSession,
} from "./session";

describe("selectKeyRingSession", () => {
  it("returns the same session until the slice changes", () => {
    const trustchain = mockKeyRingState();
    expect(selectKeyRingSession({ trustchain })).toBe(selectKeyRingSession({ trustchain }));
    expect(selectKeyRingSession({ trustchain })).not.toBe(
      selectKeyRingSession({ trustchain: { ...trustchain } }),
    );
  });

  it("exposes nothing of the state but a kind and a debug id", () => {
    expect(Object.keys(selectKeyRingSession({ trustchain: mockKeyRingState() }))).toEqual([
      "kind",
      "handleId",
    ]);
  });
});

describe("isCurrentKeyRingMember", () => {
  it("recognises this instance by its member key", () => {
    const state = mockKeyRingState();
    const session = selectKeyRingSession({ trustchain: state });
    const self = KeyRingMemberIdSchema.parse(state.memberCredentials?.pubkey);
    const other = KeyRingMemberIdSchema.parse("other");

    expect(isCurrentKeyRingMember(session, self)).toBe(true);
    expect(isCurrentKeyRingMember(session, other)).toBe(false);
  });
});

describe("isSameKeyRingMember", () => {
  it("tells a reset apart from a key tree change", () => {
    const before = mockKeyRingState();
    const treeChanged = { ...before, trustchain: null };
    const reset = {
      trustchain: null,
      memberCredentials: mockKeyRingMemberKeyRecord({ pubkey: `03${"f".repeat(64)}` }),
    };
    const session = selectKeyRingSession({ trustchain: before });

    expect(isSameKeyRingMember(session, selectKeyRingSession({ trustchain: treeChanged }))).toBe(
      true,
    );
    expect(isSameKeyRingMember(session, selectKeyRingSession({ trustchain: reset }))).toBe(false);
  });
});

describe("isSameKeyRingTree", () => {
  const state = mockKeyRingState();
  const tree = state.trustchain;

  it("is true for a copy of the same key tree, whatever the session", () => {
    const session = selectKeyRingSession({ trustchain: state });
    const copy = selectKeyRingSession({ trustchain: { ...state, trustchain: { ...tree! } } });

    expect(isSameKeyRingTree(session, copy)).toBe(true);
  });

  const changes: Array<[string, Partial<NonNullable<typeof tree>>]> = [
    ["another tree id", { rootId: KeyRingTreeIdSchema.parse("other-root") }],
    ["another path, as after a rotation", { applicationPath: "m/0'/16'/9'" }],
    ["another encryption key", { walletSyncEncryptionKey: "another-key" }],
  ];

  it.each(changes)("is false for %s, the member key kept", (_, change) => {
    const session = selectKeyRingSession({ trustchain: state });
    const changed = selectKeyRingSession({
      trustchain: { ...state, trustchain: { ...tree!, ...change } },
    });

    expect(isSameKeyRingTree(session, changed)).toBe(false);
    expect(isSameKeyRingMember(session, changed)).toBe(true);
  });

  it("is false between a key tree and none, and true between two without", () => {
    const withTree = selectKeyRingSession({ trustchain: state });
    const without = selectKeyRingSession({ trustchain: { ...state, trustchain: null } });

    expect(isSameKeyRingTree(withTree, without)).toBe(false);
    expect(isSameKeyRingTree(without, without)).toBe(true);
  });
});

describe("assertKeyRingMember", () => {
  it("accepts a member instance", () => {
    expect(() =>
      assertKeyRingMember(selectKeyRingSession({ trustchain: mockKeyRingState() })),
    ).not.toThrow();
  });

  it("throws a member removed error otherwise, shown as the v1 one", () => {
    const session = selectKeyRingSession({ trustchain: mockKeyRingState({ trustchain: null }) });
    const failure = (() => {
      try {
        assertKeyRingMember(session);
      } catch (error) {
        return error;
      }
    })();
    expect(failure).toBeInstanceOf(KeyRingMemberRemovedError);
    expect(failure).toMatchObject({ message: "trustchain or memberCredentials is not set" });
    expect(keyRingErrorForDisplay(failure)).toMatchObject({
      name: "TrustchainEjected",
      message: "trustchain or memberCredentials is not set",
    });
  });
});

describe("hasKeyRingMemberKey", () => {
  it("tells a session with a member key from one without", () => {
    expect(hasKeyRingMemberKey(selectKeyRingSession({ trustchain: mockKeyRingState() }))).toBe(
      true,
    );
    expect(
      hasKeyRingMemberKey(
        selectKeyRingSession({ trustchain: mockKeyRingState({ memberCredentials: null }) }),
      ),
    ).toBe(false);
  });
});
