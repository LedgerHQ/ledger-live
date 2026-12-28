import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { enableMapSet } from "immer";
import {
  parseAnyAccountId,
  safeParseAnyAccountId,
  type AnyAccountId,
  type LooseAnyAccountId,
} from "@domain/entity-account";
import { getDefaultAccountName, type AccountForName } from "./accountName";
import { initialAccountNamesState, type AccountNamesState } from "./schema";

// RTK freezes state through Immer; this slice keeps its names in a Map.
enableMapSet();

export const accountNamesSlice = createSlice({
  name: "accountNames",
  initialState: initialAccountNamesState,
  reducers: {
    setAccountName: (
      state,
      { payload }: PayloadAction<{ accountId: LooseAnyAccountId; name: string }>,
    ): AccountNamesState => {
      const next = new Map(state);
      const id = parseAnyAccountId(payload.accountId);
      if (!payload.name) next.delete(id);
      else next.set(id, payload.name);
      return next;
    },
    bulkSetAccountNames: (
      state,
      { payload }: PayloadAction<ReadonlyMap<AnyAccountId, string>>,
    ): AccountNamesState => {
      const next = new Map(state);
      for (const [id, name] of payload) next.set(id, name);
      return next;
    },
    setNamesForAccounts: (
      state,
      {
        payload,
      }: PayloadAction<{ accounts: AccountForName[]; editedNames: Map<LooseAnyAccountId, string> }>,
    ): AccountNamesState => {
      const next = new Map(state);
      for (const account of payload.accounts) {
        const id = parseAnyAccountId(account.id);
        const name = payload.editedNames.get(account.id) || state.get(id);
        if (name && name !== getDefaultAccountName(account)) next.set(id, name);
      }
      return next;
    },
    initFromUserData: (
      _state,
      { payload }: PayloadAction<{ id: LooseAnyAccountId; name: string }[]>,
    ): AccountNamesState => {
      const next: AccountNamesState = new Map();
      for (const { id, name } of payload) {
        const accountId = safeParseAnyAccountId(id);
        if (name && accountId) next.set(accountId, name);
      }
      return next;
    },
  },
  extraReducers: builder => {
    // The app's ADD_ACCOUNTS action carries the full account list; mirror the names it edited.
    builder.addMatcher(
      (
        action,
      ): action is {
        type: string;
        payload: { allAccounts: AccountForName[]; editedNames: Map<LooseAnyAccountId, string> };
      } => (action as { type: string }).type === "ADD_ACCOUNTS",
      (state, { payload }): AccountNamesState => {
        const next = new Map(state);
        for (const account of payload.allAccounts) {
          const id = parseAnyAccountId(account.id);
          const name = payload.editedNames.get(account.id) || state.get(id);
          if (name && name !== getDefaultAccountName(account)) next.set(id, name);
        }
        return next;
      },
    );
  },
  selectors: {
    accountNameSelector: (
      state,
      { accountId }: { accountId: LooseAnyAccountId },
    ): string | undefined => state.get(parseAnyAccountId(accountId)),
    accountNameWithDefaultSelector: (state, account: AccountForName): string =>
      state.get(parseAnyAccountId(account.id)) || getDefaultAccountName(account),
  },
});

export const { setAccountName, bulkSetAccountNames, setNamesForAccounts, initFromUserData } =
  accountNamesSlice.actions;

/** Bound to the slice state: callers pass the names map, wherever it is mounted. */
export const { accountNameSelector, accountNameWithDefaultSelector } =
  accountNamesSlice.getSelectors();
