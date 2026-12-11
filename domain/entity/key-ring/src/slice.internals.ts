import type { Action } from "@reduxjs/toolkit";
import type { KeyRingMemberKeyRecord, KeyRingState } from "./types";

// Ledger Sync v1 action types, matched by string so the entity imports nothing from the v1 package.

export const LEGACY_IMPORT_STATE = "TRUSTCHAIN_STORE_IMPORT_STATE";
export const LEGACY_RESET = "TRUSTCHAIN_STORE_RESET";
export const LEGACY_SET_TRUSTCHAIN = "TRUSTCHAIN_STORE_SET_TRUSTCHAIN";
export const LEGACY_SET_MEMBER_CREDENTIALS = "TRUSTCHAIN_STORE_SET_MEMBER_CREDENTIALS";

const LEGACY_ACTION_TYPES: ReadonlySet<string> = new Set([
  LEGACY_IMPORT_STATE,
  LEGACY_RESET,
  LEGACY_SET_TRUSTCHAIN,
  LEGACY_SET_MEMBER_CREDENTIALS,
]);

export type LegacyImportStateAction = Action<typeof LEGACY_IMPORT_STATE> & {
  payload: { trustchain: KeyRingState };
};
export type LegacyResetAction = Action<typeof LEGACY_RESET> & {
  payload: { memberCredentials: KeyRingMemberKeyRecord };
};
export type LegacySetTrustchainAction = Action<typeof LEGACY_SET_TRUSTCHAIN> & {
  payload: { trustchain: KeyRingState["trustchain"] };
};
export type LegacySetMemberCredentialsAction = Action<typeof LEGACY_SET_MEMBER_CREDENTIALS> & {
  payload: { memberCredentials: KeyRingState["memberCredentials"] };
};

type LegacyKeyRingAction =
  | LegacyImportStateAction
  | LegacyResetAction
  | LegacySetTrustchainAction
  | LegacySetMemberCredentialsAction;

/** Whether `action` is one of the four actions a v1 store dispatches, as the DevTools relay carries them. */
export function isLegacyKeyRingAction(action: Action): action is LegacyKeyRingAction {
  return LEGACY_ACTION_TYPES.has(action.type);
}
