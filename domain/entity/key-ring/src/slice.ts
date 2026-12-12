import { createSlice, isAnyOf, type PayloadAction } from "@reduxjs/toolkit";
import type {
  KeyRingMemberKeyRecord,
  KeyRingState,
  KeyRingTreeId,
  KeyRingTreeRecord,
} from "./types";

/** The state of a fresh instance: no key tree and no member key. */
export const keyRingInitialState: KeyRingState = {
  trustchain: null,
  memberCredentials: null,
};

/**
 * The key ring state of this instance, mounted by both apps under `trustchain` with the
 * persisted shape of Ledger Sync v1, so existing app data reloads unchanged. Key generation and
 * persisted-state validation live in the trust package, which dispatches its actions.
 *
 * @example
 * ```ts
 * import keyRingReducer from "@domain/entity-key-ring";
 *
 * const reducers = { trustchain: keyRingReducer };
 * ```
 */
export const keyRingSlice = createSlice({
  // The Redux key and the persisted key of both apps: never rename it.
  name: "trustchain",
  initialState: keyRingInitialState,
  reducers: {
    /** Replaces the whole state at boot. The trust package checks the member key first. */
    keyRingStateImported(_state, { payload }: PayloadAction<KeyRingState>) {
      return payload;
    },
    keyRingReset(_state, { payload }: PayloadAction<KeyRingMemberKeyRecord>) {
      return { ...keyRingInitialState, memberCredentials: payload };
    },
    keyRingTreeSet(state, { payload }: PayloadAction<KeyRingTreeRecord>) {
      state.trustchain = payload;
    },
    keyRingMemberKeySet(state, { payload }: PayloadAction<KeyRingMemberKeyRecord>) {
      state.memberCredentials = payload;
    },
  },
  selectors: {
    /**
     * The whole slice, member key and Ledger Sync key included. Reserved to the trust package:
     * features use the selectors below.
     */
    selectKeyRingSecrets(state): KeyRingState {
      return state;
    },
    selectIsKeyRingMember(state): boolean {
      return state.trustchain !== null;
    },
    selectIsLedgerSyncActive(state): boolean {
      return Boolean(state.trustchain?.rootId);
    },
    selectKeyRingTreeId(state): KeyRingTreeId | null {
      return state.trustchain?.rootId ?? null;
    },
    selectHasKeyRingMemberKey(state): boolean {
      return state.memberCredentials !== null;
    },
  },
});

/**
 * The slice's action creators. The trust package builds their payloads (generated keys, the
 * persisted state checked for its member key): features do not dispatch these.
 */
export const { keyRingStateImported, keyRingReset, keyRingTreeSet, keyRingMemberKeySet } =
  keyRingSlice.actions;

/** Matches every action of the key ring slice. The desktop persistence middleware saves the `trustchain` slice on it. */
export const isKeyRingAction = isAnyOf(
  keyRingStateImported,
  keyRingReset,
  keyRingTreeSet,
  keyRingMemberKeySet,
);

/**
 * The slice's selectors, each on the root state that mounts the slice under `trustchain`.
 * Features read `selectIsLedgerSyncActive`, `selectIsKeyRingMember`, `selectKeyRingTreeId` and
 * `selectHasKeyRingMemberKey`; `selectKeyRingSecrets` is for the trust package only.
 */
export const {
  selectKeyRingSecrets,
  selectIsKeyRingMember,
  selectIsLedgerSyncActive,
  selectKeyRingTreeId,
  selectHasKeyRingMemberKey,
} = keyRingSlice.selectors;

export default keyRingSlice.reducer;
