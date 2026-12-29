import { configureStore } from "@reduxjs/toolkit";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import type { Account } from "@ledgerhq/types-live";
import { AccountIdSchema, accountsSlice } from "@domain/entity-account";
import reducers from "~/reducers";
import { addOneAccount, deleteAccount, replaceAccounts } from "~/actions/accounts";
import { accountsSelector } from "~/reducers/accounts";
import { accountNameWithDefaultSelector, setAccountName } from "~/reducers/wallet";
import { prepareCurrency } from "~/bridge/cache";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { addDiscoveredAccounts, connectAccounts, legacyAccountsOf } from "./account-data-setup";

type SyncArgs = [unknown, unknown, unknown, unknown];
const mockSyncDetached = jest.fn<Promise<Account>, SyncArgs>();
jest.mock("@ledgerhq/live-common/account-data/full-sync/syncDetached", () => ({
  syncDetached: (...args: SyncArgs) => mockSyncDetached(...args),
}));

const eth = genAccount("eth", { currency: getCryptoCurrencyById("ethereum") });
const polygon = genAccount("polygon", { currency: getCryptoCurrencyById("polygon") });

const { selectAccountEntries, selectAccountUUIDByLegacyId } = accountsSlice.getSelectors(
  (state: ReturnType<typeof reducers>) => state.accountEntries,
);

function setup({ connected = true } = {}) {
  const store = configureStore({
    reducer: reducers,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({ serializableCheck: false, immutableCheck: false }),
  });
  if (connected) connectAccounts(store);
  return store;
}

describe("legacyAccountsOf", () => {
  it("returns the legacy accounts of the descriptors, in their order", () => {
    const store = setup();
    store.dispatch(replaceAccounts([eth, polygon]));

    const found = legacyAccountsOf(
      [fromLegacyAccount(polygon), fromLegacyAccount(eth)],
      store.getState,
    );

    expect(found.map(({ id }) => id)).toEqual([polygon.id, eth.id]);
  });

  it("leaves out a descriptor no legacy account backs", () => {
    const store = setup();
    store.dispatch(replaceAccounts([eth]));

    expect(legacyAccountsOf([fromLegacyAccount(polygon)], store.getState)).toEqual([]);
  });
});

const add = (
  store: ReturnType<typeof setup>,
  accounts: Parameters<typeof addDiscoveredAccounts>[0],
) => addDiscoveredAccounts(accounts, store.getState, store.dispatch);

describe("connectAccounts", () => {
  it("keeps one descriptor per legacy account through add, import and delete", () => {
    const store = setup();
    store.dispatch(addOneAccount(eth));
    expect(selectAccountUUIDByLegacyId(store.getState(), AccountIdSchema.parse(eth.id))).toBe(
      computeAccountUUID(fromLegacyAccount(eth)),
    );

    store.dispatch(replaceAccounts([eth, polygon]));
    expect(selectAccountEntries(store.getState())).toHaveLength(2);

    store.dispatch(deleteAccount(eth));
    expect(
      selectAccountUUIDByLegacyId(store.getState(), AccountIdSchema.parse(eth.id)),
    ).toBeUndefined();
    expect(selectAccountUUIDByLegacyId(store.getState(), AccountIdSchema.parse(polygon.id))).toBe(
      computeAccountUUID(fromLegacyAccount(polygon)),
    );
  });
});

describe("addDiscoveredAccounts", () => {
  const bitcoin = genAccount("bitcoin-discovered", {
    currency: getCryptoCurrencyById("bitcoin"),
  });

  beforeEach(() => mockSyncDetached.mockReset());

  it("should store the account its sync built", async () => {
    mockSyncDetached.mockResolvedValue(bitcoin);
    const store = setup();
    const discovered = fromLegacyAccount(bitcoin);

    await add(store, [{ descriptor: discovered }]);

    expect(mockSyncDetached).toHaveBeenCalledWith(
      discovered,
      { prepareCurrency, blacklistedTokenIds: expect.any(Array) },
      undefined,
      undefined,
    );
    expect(accountsSelector(store.getState())).toEqual([
      expect.objectContaining({ id: bitcoin.id }),
    ]);
  });

  it("should store the name the user gave the account", async () => {
    mockSyncDetached.mockResolvedValue(bitcoin);
    const store = setup();

    await add(store, [{ descriptor: fromLegacyAccount(bitcoin), name: "Savings" }]);

    expect([...store.getState().wallet.accountNames.values()]).toEqual(["Savings"]);
  });

  it("should not overwrite the name of a held account in a mixed batch", async () => {
    mockSyncDetached.mockResolvedValueOnce(eth).mockResolvedValueOnce(bitcoin);
    const store = setup();
    store.dispatch(addOneAccount(eth));
    store.dispatch(setAccountName(eth.id, "Original"));

    await add(store, [
      { descriptor: fromLegacyAccount(eth), name: "Overwritten" },
      { descriptor: fromLegacyAccount(bitcoin), name: "Savings" },
    ]);

    expect(accountNameWithDefaultSelector(store.getState().wallet, eth)).toBe("Original");
    expect(accountNameWithDefaultSelector(store.getState().wallet, bitcoin)).toBe("Savings");
  });

  it("should keep a held account when the accounts slice misses it", async () => {
    mockSyncDetached.mockResolvedValue({ ...bitcoin, operationsCount: 0 });
    const store = setup({ connected: false });
    const held = { ...bitcoin, operationsCount: 42 };
    store.dispatch(addOneAccount(held));

    await add(store, [{ descriptor: fromLegacyAccount(bitcoin) }]);

    expect(accountsSelector(store.getState())).toEqual([
      expect.objectContaining({ id: bitcoin.id, operationsCount: 42 }),
    ]);
  });
});
