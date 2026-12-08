import { createSlice } from "@reduxjs/toolkit";
import { isAccountDataReceived } from "@domain/entity-account-data";
import type { AccountUUID } from "@domain/entity-account";
import {
  initialAccountExistenceState,
  type AccountExistence,
  type AccountExistenceEntry,
} from "./schema";

/** Keys come from action payloads: one inherited from `Object.prototype` is never a record entry. */
const isInheritedKey = (key: string) => key in Object.prototype;

const entry = (
  record: Partial<Record<string, AccountExistenceEntry>>,
  key: string,
): AccountExistenceEntry | undefined => (isInheritedKey(key) ? undefined : record[key]);

export const accountExistenceSlice = createSlice({
  name: "accountExistence",
  initialState: initialAccountExistenceState,
  reducers: {},
  selectors: {
    selectAccountExistence: (state, accountUUID: AccountUUID): AccountExistence | undefined =>
      entry(state, accountUUID)?.existence,
  },
  extraReducers: builder => {
    builder.addMatcher(isAccountDataReceived("accountExistence"), (state, { payload }) => {
      const { accountUUID, data, revision } = payload;
      if (isInheritedKey(accountUUID)) return;
      const stored = state[accountUUID];
      if (stored && stored.revision > revision) return;
      state[accountUUID] = { revision, existence: data };
    });
  },
});

export const { selectAccountExistence } = accountExistenceSlice.selectors;

export default accountExistenceSlice.reducer;
