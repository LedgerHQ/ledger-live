import { configureStore } from "@reduxjs/toolkit";
import {
  accountsSlice,
  legacyAccountsSynced,
  LegacyAccountEntrySchema,
  remoteAccountsAdded,
  type AccountUUID,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { DerivationPathSchema } from "@domain/entity-derivation-path";
import { accountNamesSlice, accountNameWithDefaultSelector, setAccountName } from "../slice";
import { selectAccountDisplayNameByUUID, selectAccountNameByUUID } from "../selectors";

function makeStore() {
  return configureStore({ reducer: { accountNames: accountNamesSlice.reducer } });
}

describe("accountNameWithDefaultSelector", () => {
  const account = {
    id: "a1",
    type: "Account",
    currency: { name: "Bitcoin" },
    index: 0,
  };

  it("returns the custom name when set", () => {
    const store = makeStore();
    store.dispatch(setAccountName({ accountId: "a1", name: "Savings" }));
    expect(accountNameWithDefaultSelector(store.getState().accountNames, account)).toBe("Savings");
  });

  it("returns the default name when no custom name exists", () => {
    const store = makeStore();
    expect(accountNameWithDefaultSelector(store.getState().accountNames, account)).toBe(
      "Bitcoin 1",
    );
  });
});

describe("selectAccountNameByUUID", () => {
  const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());

  function makeStores() {
    const store = configureStore({
      reducer: {
        accountNames: accountNamesSlice.reducer,
        accountEntries: accountsSlice.reducer,
      },
    });
    store.dispatch(legacyAccountsSynced([entry]));
    return store;
  }

  it("reads the name stored under the account's legacy id", () => {
    const store = makeStores();
    store.dispatch(setAccountName({ accountId: entry.legacyId, name: "Savings" }));
    const { accountNames, accountEntries } = store.getState();
    expect(selectAccountNameByUUID(accountNames, accountEntries, entry.accountUUID)).toBe(
      "Savings",
    );
  });

  it("is undefined for an account without a custom name", () => {
    const { accountNames, accountEntries } = makeStores().getState();
    expect(
      selectAccountNameByUUID(accountNames, accountEntries, entry.accountUUID),
    ).toBeUndefined();
  });

  it("is undefined for an account without a legacy id", () => {
    const store = makeStores();
    store.dispatch(setAccountName({ accountId: entry.legacyId, name: "Savings" }));
    const { accountNames } = store.getState();
    const remoteOnly = mockAccountEntry({ legacyId: undefined });
    const accountEntries = {
      ids: [remoteOnly.accountUUID],
      entities: { [remoteOnly.accountUUID]: remoteOnly },
      byLegacyId: {},
    };
    expect(
      selectAccountNameByUUID(accountNames, accountEntries, remoteOnly.accountUUID),
    ).toBeUndefined();
  });
});

describe("selectAccountDisplayNameByUUID", () => {
  const baseDescriptor = mockAccountEntry().descriptor;

  function makeStores(descriptorOverrides?: Partial<typeof baseDescriptor>) {
    const descriptor = { ...baseDescriptor, ...descriptorOverrides };
    const entry = LegacyAccountEntrySchema.parse(mockAccountEntry({ descriptor }));
    const store = configureStore({
      reducer: {
        accountNames: accountNamesSlice.reducer,
        accountEntries: accountsSlice.reducer,
      },
    });
    store.dispatch(legacyAccountsSynced([entry]));
    return { store, entry };
  }

  const displayName = (store: ReturnType<typeof makeStores>["store"], uuid: AccountUUID) => {
    const { accountNames, accountEntries } = store.getState();
    return selectAccountDisplayNameByUUID(accountNames, accountEntries, uuid);
  };

  it("returns the custom name when the account has one", () => {
    const { store, entry } = makeStores();
    store.dispatch(setAccountName({ accountId: entry.legacyId, name: "Savings" }));
    expect(displayName(store, entry.accountUUID)).toBe("Savings");
  });

  it("falls back to the currency name and account number derived from the descriptor path", () => {
    const { store, entry } = makeStores({ path: DerivationPathSchema.parse("m/44h/60h/2h/0/0") });
    expect(displayName(store, entry.accountUUID)).toBe("Ethereum 3");
  });

  it("derives the default name for a remote-only account without a legacy id", () => {
    const remote = mockAccountEntry({
      legacyId: undefined,
      descriptor: { ...baseDescriptor, path: DerivationPathSchema.parse("m/44h/60h/1h/0/0") },
    });
    const store = configureStore({
      reducer: {
        accountNames: accountNamesSlice.reducer,
        accountEntries: accountsSlice.reducer,
      },
    });
    store.dispatch(remoteAccountsAdded([remote]));
    expect(displayName(store, remote.accountUUID)).toBe("Ethereum 2");
  });

  it("is undefined when the descriptor path matches no derivation mode", () => {
    const { store, entry } = makeStores({ path: DerivationPathSchema.parse("m/99h/60h/0h/0/0") });
    expect(displayName(store, entry.accountUUID)).toBeUndefined();
  });

  it("is undefined when the descriptor network names a currency that does not exist", () => {
    const { store, entry } = makeStores({
      network: "not_a_currency" as typeof baseDescriptor.network,
    });
    expect(displayName(store, entry.accountUUID)).toBeUndefined();
  });

  it("numbers accounts sharing a path without an account segment by their order on that network", () => {
    const hederaPath = DerivationPathSchema.parse("m/44/3030");
    const hederaNetwork = "hedera" as typeof baseDescriptor.network;
    const first = mockAccountEntry({
      legacyId: undefined,
      descriptor: {
        ...baseDescriptor,
        network: hederaNetwork,
        key: "0.0.123" as typeof baseDescriptor.key,
        path: hederaPath,
      },
    });
    const second = mockAccountEntry({
      legacyId: undefined,
      descriptor: {
        ...baseDescriptor,
        network: hederaNetwork,
        key: "0.0.456" as typeof baseDescriptor.key,
        path: hederaPath,
      },
    });
    const store = configureStore({
      reducer: {
        accountNames: accountNamesSlice.reducer,
        accountEntries: accountsSlice.reducer,
      },
    });
    store.dispatch(remoteAccountsAdded([first, second]));
    expect(displayName(store, first.accountUUID)).toBe("Hedera 1");
    expect(displayName(store, second.accountUUID)).toBe("Hedera 2");
  });

  it("is undefined when the account uuid is unknown", () => {
    const { store } = makeStores();
    const other = mockAccountEntry({
      descriptor: { ...baseDescriptor, path: DerivationPathSchema.parse("m/44h/60h/5h/0/0") },
    });
    expect(displayName(store, other.accountUUID)).toBeUndefined();
  });
});
