import { createSlice } from "@reduxjs/toolkit";
import { isAccountDataReceived } from "@domain/entity-account-data";
import type { AccountUUID } from "@domain/entity-account";
import { initialAccountTronState, type TronAccountResources } from "./schema";

const isInheritedKey = (key: string) => key in Object.prototype;

export const accountTronSlice = createSlice({
  name: "accountTron",
  initialState: initialAccountTronState,
  reducers: {},
  selectors: {
    selectTronAccountResources: (
      state,
      accountUUID: AccountUUID,
    ): TronAccountResources | undefined =>
      isInheritedKey(accountUUID) ? undefined : state[accountUUID],
  },
  extraReducers: builder => {
    builder.addMatcher(isAccountDataReceived("tronResources"), (state, { payload }) => {
      if (isInheritedKey(payload.accountUUID)) return;
      state[payload.accountUUID] = payload.data;
    });
  },
});

export const { selectTronAccountResources } = accountTronSlice.selectors;

export default accountTronSlice.reducer;
