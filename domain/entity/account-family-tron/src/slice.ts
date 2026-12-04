import { createSlice } from "@reduxjs/toolkit";
import { isAccountDataReceived } from "@domain/entity-account-data";
import type { AccountUUID } from "@domain/entity-account";
import { initialAccountFamilyTronState, type AccountTronResources } from "./schema";

const isInheritedKey = (key: string) => key in Object.prototype;

export const accountFamilyTronSlice = createSlice({
  name: "accountFamilyTron",
  initialState: initialAccountFamilyTronState,
  reducers: {},
  selectors: {
    selectAccountTronResources: (
      state,
      accountUUID: AccountUUID,
    ): AccountTronResources | undefined =>
      Object.hasOwn(state, accountUUID) ? state[accountUUID] : undefined,
  },
  extraReducers: builder => {
    builder.addMatcher(isAccountDataReceived("tron:resources"), (state, { payload }) => {
      if (isInheritedKey(payload.accountUUID)) return;
      state[payload.accountUUID] = payload.data;
    });
  },
});

export const { selectAccountTronResources } = accountFamilyTronSlice.selectors;

export default accountFamilyTronSlice.reducer;
