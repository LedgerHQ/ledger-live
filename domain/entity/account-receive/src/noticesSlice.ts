import { createSlice } from "@reduxjs/toolkit";
import type { AccountUUID } from "@domain/entity-account";
import { isAccountDataReceived } from "@domain/entity-account-data";
import { initialAccountReceiveNoticesState } from "./schema";

export const accountReceiveNoticesSlice = createSlice({
  name: "accountReceiveNotices",
  initialState: initialAccountReceiveNoticesState,
  reducers: {},
  selectors: {
    selectAccountReceiveNotices: (state, accountUUID: AccountUUID) => state[accountUUID]?.notices,
  },
  extraReducers: builder => {
    builder.addMatcher(isAccountDataReceived("receiveNotices"), (state, { payload }) => {
      const { accountUUID, revision, data } = payload;
      if (accountUUID in Object.prototype || (state[accountUUID]?.revision ?? -1) > revision)
        return;
      state[accountUUID] = { notices: data, revision };
    });
  },
});

export const { selectAccountReceiveNotices } = accountReceiveNoticesSlice.selectors;
