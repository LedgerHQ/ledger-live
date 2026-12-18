/**
 * @jest-environment node
 */
import { combineReducers, configureStore, type UnknownAction } from "@reduxjs/toolkit";
import keyRingReducer, {
  KeyRingTreeIdSchema,
  keyRingMemberKeySet,
  keyRingReset,
  keyRingStateImported,
  keyRingTreeSet,
} from "@domain/entity-key-ring";
import {
  mockKeyRingMemberKeyRecord,
  mockKeyRingTreeRecord,
} from "@domain/entity-key-ring/schema.mock";
import { createWebToolsStore } from "../createWebToolsStore";

const SEED = {
  trustchain: mockKeyRingTreeRecord({ rootId: KeyRingTreeIdSchema.parse("seed-root") }),
  memberCredentials: mockKeyRingMemberKeyRecord(),
};
const NEXT_TREE = mockKeyRingTreeRecord({ rootId: KeyRingTreeIdSchema.parse("next-root") });
const NEXT_MEMBER_KEY = mockKeyRingMemberKeyRecord({
  pubkey: `03${"c".repeat(64)}`,
  privatekey: "d".repeat(64),
});

const sliceActions: [string, UnknownAction][] = [
  ["keyRingStateImported", keyRingStateImported({ ...SEED, trustchain: NEXT_TREE })],
  ["keyRingReset", keyRingReset(NEXT_MEMBER_KEY)],
  ["keyRingTreeSet", keyRingTreeSet(NEXT_TREE)],
  ["keyRingMemberKeySet", keyRingMemberKeySet(NEXT_MEMBER_KEY)],
];

type RelayStore = Readonly<{
  getState: () => { trustchain: unknown };
  dispatch: (action: UnknownAction) => unknown;
}>;

function trustchainOf(store: RelayStore) {
  return store.getState().trustchain;
}

function createSliceStore(): RelayStore {
  return configureStore({ reducer: combineReducers({ trustchain: keyRingReducer }) });
}

describe("web-tools DevTools copy-store relay", () => {
  const mirror: RelayStore = createWebToolsStore("web-tools-test");
  let sliceStore: RelayStore;

  beforeEach(() => {
    sliceStore = createSliceStore();
    for (const store of [sliceStore, mirror]) {
      store.dispatch(keyRingStateImported(SEED));
    }
  });

  function relayFrom(origin: "slice" | "mirror", action: UnknownAction) {
    const byOrigin = { slice: sliceStore, mirror };
    byOrigin[origin].dispatch(action);
    for (const [name, target] of Object.entries(byOrigin)) {
      if (name !== origin) target.dispatch(action);
    }
  }

  describe.each(sliceActions)("slice action %s", (_, action) => {
    it.each(["slice", "mirror"] as const)(
      "converges the slice store and the mirror when %s sends it",
      origin => {
        relayFrom(origin, action);

        expect(trustchainOf(mirror)).toEqual(trustchainOf(sliceStore));
        expect(trustchainOf(mirror)).not.toEqual(SEED);
      },
    );
  });
});
