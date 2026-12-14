import { configureStore } from "@reduxjs/toolkit";
import { KeyRingTreeIdSchema } from "./schema";
import { mockKeyRingMemberKeyRecord, mockKeyRingTreeRecord } from "./schema.mock";
import { mockKeyRingState } from "./slice.mock";
import reducer, {
  isKeyRingAction,
  keyRingInitialState,
  keyRingMemberKeySet,
  keyRingReset,
  keyRingStateImported,
  keyRingTreeSet,
  selectHasKeyRingMemberKey,
  selectIsKeyRingMember,
  selectIsLedgerSyncActive,
  selectKeyRingSecrets,
  selectKeyRingTreeId,
} from "./slice";
import type { KeyRingState } from "./types";

function makeStore(preloaded?: KeyRingState) {
  return configureStore({
    reducer: { trustchain: reducer },
    preloadedState: preloaded ? { trustchain: preloaded } : undefined,
  });
}

describe("keyRingSlice reducers", () => {
  it("starts empty", () => {
    expect(reducer(undefined, { type: "" })).toEqual(keyRingInitialState);
  });

  it("keyRingStateImported replaces the state with the payload as is", () => {
    const persisted = { ...mockKeyRingState(), legacyField: "kept" };
    const next = reducer(keyRingInitialState, keyRingStateImported(persisted));
    expect(JSON.stringify(next)).toBe(JSON.stringify(persisted));
  });

  it("keyRingReset drops the key tree and keeps only the new member key", () => {
    const memberKey = mockKeyRingMemberKeyRecord({ pubkey: `03${"d".repeat(64)}` });
    expect(reducer(mockKeyRingState(), keyRingReset(memberKey))).toEqual({
      trustchain: null,
      memberCredentials: memberKey,
    });
  });

  it("keyRingTreeSet replaces the key tree and keeps the member key", () => {
    const state = mockKeyRingState();
    const tree = mockKeyRingTreeRecord({ applicationPath: "m/0'/16'/1'" });
    expect(reducer(state, keyRingTreeSet(tree))).toEqual({ ...state, trustchain: tree });
  });

  it("keyRingMemberKeySet replaces the member key and keeps the key tree", () => {
    const state = mockKeyRingState();
    const memberKey = mockKeyRingMemberKeyRecord({ privatekey: "e".repeat(64) });
    expect(reducer(state, keyRingMemberKeySet(memberKey))).toEqual({
      ...state,
      memberCredentials: memberKey,
    });
  });

  it("uses the trustchain action type namespace", () => {
    expect(keyRingTreeSet(mockKeyRingTreeRecord()).type).toBe("trustchain/keyRingTreeSet");
  });
});

describe("isKeyRingAction", () => {
  it("matches every key ring action and nothing else", () => {
    expect(isKeyRingAction(keyRingStateImported(mockKeyRingState()))).toBe(true);
    expect(isKeyRingAction(keyRingReset(mockKeyRingMemberKeyRecord()))).toBe(true);
    expect(isKeyRingAction(keyRingTreeSet(mockKeyRingTreeRecord()))).toBe(true);
    expect(isKeyRingAction(keyRingMemberKeySet(mockKeyRingMemberKeyRecord()))).toBe(true);
    expect(isKeyRingAction({ type: "trustchain/other" })).toBe(false);
    expect(isKeyRingAction({ type: "TRUSTCHAIN_STORE_OTHER" })).toBe(false);
  });

  it.each([
    "TRUSTCHAIN_STORE_IMPORT_STATE",
    "TRUSTCHAIN_STORE_RESET",
    "TRUSTCHAIN_STORE_SET_TRUSTCHAIN",
    "TRUSTCHAIN_STORE_SET_MEMBER_CREDENTIALS",
  ])("matches the v1 action %s", type => {
    expect(isKeyRingAction({ type })).toBe(true);
  });
});

describe("keyRingSlice v1 actions", () => {
  it("TRUSTCHAIN_STORE_IMPORT_STATE replaces the state with the trustchain of the payload", () => {
    const imported = mockKeyRingState();
    const next = reducer(keyRingInitialState, {
      type: "TRUSTCHAIN_STORE_IMPORT_STATE",
      payload: { trustchain: imported },
    });
    expect(next).toEqual(imported);
  });

  it("TRUSTCHAIN_STORE_RESET drops the key tree and keeps only the new member key", () => {
    const memberKey = mockKeyRingMemberKeyRecord({ pubkey: `03${"d".repeat(64)}` });
    const next = reducer(mockKeyRingState(), {
      type: "TRUSTCHAIN_STORE_RESET",
      payload: { memberCredentials: memberKey },
    });
    expect(next).toEqual({ trustchain: null, memberCredentials: memberKey });
  });

  it("TRUSTCHAIN_STORE_SET_TRUSTCHAIN replaces the key tree and keeps the member key", () => {
    const state = mockKeyRingState();
    const tree = mockKeyRingTreeRecord({ applicationPath: "m/0'/16'/1'" });
    const next = reducer(state, {
      type: "TRUSTCHAIN_STORE_SET_TRUSTCHAIN",
      payload: { trustchain: tree },
    });
    expect(next).toEqual({ ...state, trustchain: tree });
  });

  it("TRUSTCHAIN_STORE_SET_MEMBER_CREDENTIALS replaces the member key and keeps the key tree", () => {
    const state = mockKeyRingState();
    const memberKey = mockKeyRingMemberKeyRecord({ privatekey: "e".repeat(64) });
    const next = reducer(state, {
      type: "TRUSTCHAIN_STORE_SET_MEMBER_CREDENTIALS",
      payload: { memberCredentials: memberKey },
    });
    expect(next).toEqual({ ...state, memberCredentials: memberKey });
  });

  it("ignores a v1 type it does not know", () => {
    const state = mockKeyRingState();
    expect(reducer(state, { type: "TRUSTCHAIN_STORE_OTHER", payload: {} })).toBe(state);
  });
});

describe("keyRingSlice selectors", () => {
  it("reads a member instance", () => {
    const state = makeStore(mockKeyRingState()).getState();
    expect(selectIsKeyRingMember(state)).toBe(true);
    expect(selectIsLedgerSyncActive(state)).toBe(true);
    expect(selectKeyRingTreeId(state)).toBe("mock-root-id");
    expect(selectHasKeyRingMemberKey(state)).toBe(true);
    expect(selectKeyRingSecrets(state)).toBe(state.trustchain);
  });

  it("reads an instance with a member key and no key tree", () => {
    const state = makeStore(mockKeyRingState({ trustchain: null })).getState();
    expect(selectIsKeyRingMember(state)).toBe(false);
    expect(selectIsLedgerSyncActive(state)).toBe(false);
    expect(selectKeyRingTreeId(state)).toBeNull();
    expect(selectHasKeyRingMemberKey(state)).toBe(true);
  });

  it("reads Ledger Sync as inactive when the key tree has no root id", () => {
    const state = makeStore(
      mockKeyRingState({
        trustchain: mockKeyRingTreeRecord({ rootId: KeyRingTreeIdSchema.parse("") }),
      }),
    ).getState();
    expect(selectIsKeyRingMember(state)).toBe(true);
    expect(selectIsLedgerSyncActive(state)).toBe(false);
  });

  it("reads the empty state", () => {
    const state = makeStore().getState();
    expect(selectIsKeyRingMember(state)).toBe(false);
    expect(selectHasKeyRingMemberKey(state)).toBe(false);
  });
});
