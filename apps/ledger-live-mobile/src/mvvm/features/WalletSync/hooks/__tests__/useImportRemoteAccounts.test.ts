import { accountsSlice, remoteAccountsAdded } from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { importRemoteAccount } from "@ledgerhq/live-common/walletSync/accounts";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account } from "@ledgerhq/types-live";
import type { State } from "~/reducers/types";
import { act, renderHook, waitFor } from "@tests/test-renderer";
import { connectAccounts } from "~/config/account-data-setup";
import { useImportRemoteAccounts } from "../useImportRemoteAccounts";

jest.mock("@ledgerhq/live-common/walletSync/accounts", () => ({
  ...jest.requireActual("@ledgerhq/live-common/walletSync/accounts"),
  importRemoteAccount: jest.fn(),
}));

const { selectAccountEntries, selectAccountEntry } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

const account = genAccount("remote-import", { currency: getCryptoCurrencyById("ethereum") });
const descriptor = fromLegacyAccount(account);
const accountUUID = computeAccountUUID(descriptor);

function renderImport(enabled = true) {
  const rendered = renderHook(() => useImportRemoteAccounts(enabled), {
    overrideInitialState: state => ({
      ...state,
      accountEntries: accountsSlice.reducer(
        undefined,
        remoteAccountsAdded([{ accountUUID, descriptor }]),
      ),
    }),
  });
  connectAccounts(rendered.store);
  return rendered;
}

describe("useImportRemoteAccounts", () => {
  beforeEach(() => {
    jest.mocked(importRemoteAccount).mockReset();
  });

  it("adds the imported account, which then backs the remote entry", async () => {
    jest.mocked(importRemoteAccount).mockResolvedValue(account);
    const { store } = renderImport();

    await waitFor(() => {
      expect(store.getState().accounts.active.map((a: Account) => a.id)).toEqual([account.id]);
    });
    expect(importRemoteAccount).toHaveBeenCalledWith(descriptor, expect.anything(), undefined);
    expect(selectAccountEntries(store.getState())).toEqual([
      { accountUUID, descriptor, legacyId: account.id },
    ]);
  });

  it("clears the remote entry when the imported account mirrors to another one", async () => {
    const other = genAccount("remote-import-other", {
      currency: getCryptoCurrencyById("ethereum"),
    });
    jest.mocked(importRemoteAccount).mockResolvedValue(other);
    const { store } = renderImport();

    await waitFor(() => {
      expect(store.getState().accounts.active.map((a: Account) => a.id)).toEqual([other.id]);
    });
    expect(selectAccountEntry(store.getState(), accountUUID)).toBeUndefined();
  });

  it("backs off after a failure, then retries", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.mocked(importRemoteAccount).mockRejectedValue(new Error("network down"));
    const { store } = renderImport();

    await waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    await act(() => jest.advanceTimersByTimeAsync(30_000));
    expect(importRemoteAccount).toHaveBeenCalledTimes(1);

    await act(() => jest.advanceTimersByTimeAsync(30_000));
    expect(importRemoteAccount).toHaveBeenCalledTimes(2);
    expect(store.getState().accounts.active).toEqual([]);
    warn.mockRestore();
  });

  it("imports nothing while Ledger Sync does not run", async () => {
    renderImport(false);
    await act(() => jest.advanceTimersByTimeAsync(60_000));
    expect(importRemoteAccount).not.toHaveBeenCalled();
  });
});
