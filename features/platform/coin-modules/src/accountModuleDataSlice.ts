import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { remoteAccountsRemoved, type AccountUUID } from "@domain/entity-account";
import {
  compareNewestFirst,
  fromJsonOperation,
  paginate,
  toJsonOperation,
  type HistoryStore,
  type JsonOperation,
  type JsonValue,
  type StateStore,
  type Versioned,
} from "@ledgerhq/account-module-framework";
import type { AccountStores, AccountStoresOf } from "./accountStores";

/** One account's account module data, as JSON: its versioned state and its history by operation id. */
export type AccountModuleDataEntry = {
  state?: Versioned<JsonValue>;
  history: Record<string, JsonOperation>;
};

export type AccountModuleDataState = Partial<Record<AccountUUID, AccountModuleDataEntry>>;

export const initialAccountModuleDataState: AccountModuleDataState = {};

const entryOf = (state: AccountModuleDataState, accountUUID: AccountUUID) => {
  const entry = state[accountUUID] ?? { history: {} };
  state[accountUUID] = entry;
  return entry;
};

const forget = (state: AccountModuleDataState, accountUUIDs: readonly AccountUUID[]) => {
  for (const accountUUID of accountUUIDs) delete state[accountUUID];
};

export const accountModuleDataSlice = createSlice({
  name: "accountModuleData",
  initialState: initialAccountModuleDataState,
  reducers: {
    accountModuleStatePut(
      state,
      { payload }: PayloadAction<{ accountUUID: AccountUUID; state: Versioned<JsonValue> }>,
    ) {
      entryOf(state, payload.accountUUID).state = payload.state;
    },
    accountModuleHistoryUpserted(
      state,
      { payload }: PayloadAction<{ accountUUID: AccountUUID; operations: JsonOperation[] }>,
    ) {
      const { history } = entryOf(state, payload.accountUUID);
      for (const operation of payload.operations) history[operation.id] = operation;
    },
    accountModuleHistoryRemoved(
      state,
      { payload }: PayloadAction<{ accountUUID: AccountUUID; ids: readonly string[] }>,
    ) {
      const entry = state[payload.accountUUID];
      if (!entry) return;
      for (const id of payload.ids) delete entry.history[id];
    },
    /** The data of accounts the wallet no longer has. */
    accountModuleDataRemoved(state, { payload }: PayloadAction<readonly AccountUUID[]>) {
      forget(state, payload);
    },
  },
  extraReducers: builder => {
    builder.addCase(remoteAccountsRemoved, (state, { payload }) => forget(state, payload));
  },
});

export const {
  accountModuleStatePut,
  accountModuleHistoryUpserted,
  accountModuleHistoryRemoved,
  accountModuleDataRemoved,
} = accountModuleDataSlice.actions;

type AccountModuleDataStore = {
  getState: () => AccountModuleDataState;
  dispatch: (action: PayloadAction<unknown>) => unknown;
};

function historyStoreOf(store: AccountModuleDataStore, accountUUID: AccountUUID): HistoryStore {
  return {
    upsert: async operations => {
      store.dispatch(
        accountModuleHistoryUpserted({ accountUUID, operations: operations.map(toJsonOperation) }),
      );
    },
    remove: async ids => {
      store.dispatch(accountModuleHistoryRemoved({ accountUUID, ids: [...ids] }));
    },
    list: async options => {
      const history = store.getState()[accountUUID]?.history ?? {};
      return paginate(
        Object.values(history).map(fromJsonOperation).sort(compareNewestFirst),
        options,
      );
    },
  };
}

function stateStoreOf(store: AccountModuleDataStore, accountUUID: AccountUUID): StateStore {
  return {
    get: async () => store.getState()[accountUUID]?.state,
    put: async state => {
      store.dispatch(accountModuleStatePut({ accountUUID, state }));
    },
  };
}

/** The account stores of the host, kept in the `accountModuleData` slice: the only copy, which the app persists. */
export function createReduxAccountStores(store: AccountModuleDataStore): AccountStoresOf {
  const storesByAccount = new Map<string, AccountStores>();
  return accountUUID => {
    let stores = storesByAccount.get(accountUUID);
    if (!stores) {
      const uuid = accountUUID as AccountUUID;
      stores = { state: stateStoreOf(store, uuid), history: historyStoreOf(store, uuid) };
      storesByAccount.set(accountUUID, stores);
    }
    return stores;
  };
}

export type AccountModuleDataReduxStore<S> = {
  getState: () => S;
  dispatch: (action: ReturnType<typeof accountModuleDataRemoved>) => unknown;
  subscribe: (listener: () => void) => () => void;
};

/**
 * Removes an account's data once the wallet removes the account. Only an account seen before and
 * now gone is removed: data restored before the accounts are listed stays.
 */
export function connectAccountModuleData<S>(
  store: AccountModuleDataReduxStore<S>,
  selectAccountUUIDs: (state: S) => readonly AccountUUID[],
): () => void {
  let known: ReadonlySet<AccountUUID> = new Set(selectAccountUUIDs(store.getState()));
  let lastAccountUUIDs: readonly AccountUUID[] | undefined;
  const sync = () => {
    const accountUUIDs = selectAccountUUIDs(store.getState());
    if (accountUUIDs === lastAccountUUIDs) return;
    lastAccountUUIDs = accountUUIDs;
    const current = new Set(accountUUIDs);
    const removed = [...known].filter(accountUUID => !current.has(accountUUID));
    known = current;
    if (removed.length > 0) store.dispatch(accountModuleDataRemoved(removed));
  };
  return store.subscribe(sync);
}
