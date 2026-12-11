import type {
  KeyRingMemberKeyRecord,
  KeyRingState,
  KeyRingTreeRecord,
} from "@domain/entity-key-ring";
import type { KeyRingMemberKeyUpdate, KeyRingSession, KeyRingTreeUpdate } from "../../types";
import { createOpaqueHandleKind } from "./opaqueHandle";

/** The session of `state`: one per slice state, so a selector returns the same session until the slice changes. */
export function sessionOf(state: KeyRingState): KeyRingSession {
  const existing = sessionsByState.get(state);
  if (existing) return existing;
  const session = sessionHandles.wrap(state);
  sessionsByState.set(state, session);
  return session;
}

/** The slice state behind `session`. Throws on a session `sessionOf` did not create. */
export function stateOf(session: KeyRingSession): KeyRingState {
  return sessionHandles.unwrap(session);
}

/** Wraps a key tree record in an opaque update. */
export function treeUpdateOf(record: KeyRingTreeRecord): KeyRingTreeUpdate {
  return treeUpdateHandles.wrap(record);
}

/** The key tree record behind `update`. Throws on an update `treeUpdateOf` did not create. */
export function treeRecordOf(update: KeyRingTreeUpdate): KeyRingTreeRecord {
  return treeUpdateHandles.unwrap(update);
}

/** Wraps a member key record in an opaque update. */
export function memberKeyUpdateOf(record: KeyRingMemberKeyRecord): KeyRingMemberKeyUpdate {
  return memberKeyUpdateHandles.wrap(record);
}

/** The member key record behind `update`. Throws on an update `memberKeyUpdateOf` did not create. */
export function memberKeyRecordOf(update: KeyRingMemberKeyUpdate): KeyRingMemberKeyRecord {
  return memberKeyUpdateHandles.unwrap(update);
}

// Opaque values are frozen tokens; what they stand for lives here, out of reach of callers.
const sessionHandles = createOpaqueHandleKind<"KeyRingSession", KeyRingState>("KeyRingSession");
const treeUpdateHandles = createOpaqueHandleKind<"KeyRingTreeUpdate", KeyRingTreeRecord>(
  "KeyRingTreeUpdate",
);
const memberKeyUpdateHandles = createOpaqueHandleKind<
  "KeyRingMemberKeyUpdate",
  KeyRingMemberKeyRecord
>("KeyRingMemberKeyUpdate");
const sessionsByState = new WeakMap<KeyRingState, KeyRingSession>();
