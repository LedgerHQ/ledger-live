/**
 * @jest-environment node
 */
import { combineReducers, configureStore, type UnknownAction } from "@reduxjs/toolkit";
import {
  getInitialStore,
  importTrustchainStoreState,
  resetTrustchainStore,
  setMemberCredentials,
  setTrustchain,
  trustchainHandlers,
  type TrustchainStore,
} from "@ledgerhq/ledger-key-ring-protocol/store";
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
import { setEnv } from "@shared/env";

// calApiExtra rejects an empty client version when the store is created, and its default is empty.
setEnv("LEDGER_CLIENT_VERSION", "web-tools-test");

const SEED = {
  trustchain: mockKeyRingTreeRecord({ rootId: KeyRingTreeIdSchema.parse("seed-root") }),
  memberCredentials: mockKeyRingMemberKeyRecord(),
};
const NEXT_TREE = mockKeyRingTreeRecord({ rootId: KeyRingTreeIdSchema.parse("next-root") });
const NEXT_MEMBER_KEY = mockKeyRingMemberKeyRecord({
  pubkey: `03${"c".repeat(64)}`,
  privatekey: "d".repeat(64),
});

const v1Actions: [string, UnknownAction][] = [
  ["TRUSTCHAIN_STORE_IMPORT_STATE", importTrustchainStoreState({ ...SEED, trustchain: NEXT_TREE })],
  ["TRUSTCHAIN_STORE_RESET", resetTrustchainStore()],
  ["TRUSTCHAIN_STORE_SET_TRUSTCHAIN", setTrustchain(NEXT_TREE)],
  ["TRUSTCHAIN_STORE_SET_MEMBER_CREDENTIALS", setMemberCredentials(NEXT_MEMBER_KEY)],
];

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

function createV1Store(): RelayStore {
  function v1Reducer(state: TrustchainStore = getInitialStore(), action: UnknownAction) {
    const handlers: Record<string, (s: TrustchainStore, a: never) => TrustchainStore> =
      trustchainHandlers;
    return Object.hasOwn(handlers, action.type)
      ? handlers[action.type](state, action as never)
      : state;
  }
  return configureStore({ reducer: combineReducers({ trustchain: v1Reducer }) });
}

function createSliceStore(): RelayStore {
  return configureStore({ reducer: combineReducers({ trustchain: keyRingReducer }) });
}

describe("web-tools DevTools copy-store relay", () => {
  let mirror: RelayStore;
  let v1Store: RelayStore;
  let sliceStore: RelayStore;

  beforeAll(async () => {
    ({ store: mirror } = await import("../index"));
  });

  beforeEach(() => {
    v1Store = createV1Store();
    sliceStore = createSliceStore();
    for (const store of [v1Store, sliceStore, mirror]) {
      store.dispatch(importTrustchainStoreState(SEED));
    }
  });

  function relayFrom(origin: "v1" | "slice" | "mirror", action: UnknownAction) {
    const byOrigin = { v1: v1Store, slice: sliceStore, mirror };
    byOrigin[origin].dispatch(action);
    for (const [name, target] of Object.entries(byOrigin)) {
      if (name !== origin) target.dispatch(action);
    }
  }

  describe.each(v1Actions)("v1 action %s", (_, action) => {
    it.each(["v1", "slice", "mirror"] as const)(
      "converges the three stores when %s sends it",
      origin => {
        relayFrom(origin, action);

        expect(trustchainOf(sliceStore)).toEqual(trustchainOf(v1Store));
        expect(trustchainOf(mirror)).toEqual(trustchainOf(v1Store));
        expect(trustchainOf(mirror)).not.toEqual(SEED);
      },
    );
  });

  describe.each(sliceActions)("slice action %s", (_, action) => {
    it.each(["slice", "mirror"] as const)(
      "converges the slice store and the mirror when %s sends it",
      origin => {
        relayFrom(origin, action);

        expect(trustchainOf(mirror)).toEqual(trustchainOf(sliceStore));
        expect(trustchainOf(mirror)).not.toEqual(SEED);
      },
    );

    it("leaves a v1 store unchanged: the relay never sends it a slice action", () => {
      relayFrom("slice", action);

      expect(trustchainOf(v1Store)).toEqual(SEED);
    });
  });
});
