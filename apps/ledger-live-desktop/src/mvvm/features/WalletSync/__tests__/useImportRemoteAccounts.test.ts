import { act, waitFor } from "@testing-library/react";
import { remoteAccountsAdded } from "@domain/entity-account";
import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { importRemoteAccount } from "@ledgerhq/live-common/walletSync/accounts";
import { renderHook } from "tests/testSetup";
import { connectAccounts } from "~/config/account-data-setup";
import type { State } from "~/renderer/reducers";
import { useImportRemoteAccounts } from "../hooks/useImportRemoteAccounts";

jest.mock("@ledgerhq/live-common/walletSync/accounts", () => ({
  ...jest.requireActual("@ledgerhq/live-common/walletSync/accounts"),
  importRemoteAccount: jest.fn(),
}));

const account = genAccount("remote-only-account");
const descriptor = fromLegacyAccount(account);
const accountUUID = computeAccountUUID(descriptor);
const remoteEntry = { accountUUID, descriptor };

function renderImport(enabled = true) {
  const rendered = renderHook(() => useImportRemoteAccounts(enabled));
  connectAccounts(rendered.store);
  act(() => {
    rendered.store.dispatch(remoteAccountsAdded([remoteEntry]));
  });
  return rendered;
}

const entryOf = (state: State) => state.accountEntries.entities[accountUUID];

describe("useImportRemoteAccounts", () => {
  beforeEach(() => {
    jest.mocked(importRemoteAccount).mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("adds the imported account, which then backs the remote-only entry", async () => {
    jest.mocked(importRemoteAccount).mockResolvedValue(account);

    const { store } = renderImport();

    await waitFor(() =>
      expect(store.getState().accounts.map(({ id }) => id)).toEqual([account.id]),
    );
    expect(importRemoteAccount).toHaveBeenCalledWith(descriptor, expect.anything(), undefined);
    expect(entryOf(store.getState())?.legacyId).toBe(account.id);
    expect(store.getState().accountEntries.ids).toEqual([accountUUID]);
  });

  it("drops an import that resolves after the hook unmounts", async () => {
    let resolveImport: (value: typeof account) => void = () => {};
    jest.mocked(importRemoteAccount).mockReturnValue(
      new Promise(resolve => {
        resolveImport = resolve;
      }),
    );
    const { store, unmount } = renderImport();
    await waitFor(() => expect(importRemoteAccount).toHaveBeenCalled());

    unmount();
    await act(async () => resolveImport(account));

    expect(store.getState().accounts).toEqual([]);
  });

  it("imports with the context Ledger Sync holds for the account", async () => {
    jest.mocked(importRemoteAccount).mockResolvedValue(account);
    const rendered = renderHook(() => useImportRemoteAccounts(true));
    connectAccounts(rendered.store);
    act(() => {
      rendered.store.dispatch(
        walletSyncUpdate({
          data: { accounts: { descriptors: [], contexts: { [accountUUID]: { viewKey: "vk" } } } },
          version: 1,
        }),
      );
      rendered.store.dispatch(remoteAccountsAdded([remoteEntry]));
    });

    await waitFor(() =>
      expect(importRemoteAccount).toHaveBeenCalledWith(descriptor, expect.anything(), {
        viewKey: "vk",
      }),
    );
  });

  it("backs off after a failed import, then retries", async () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.mocked(importRemoteAccount).mockRejectedValue(new Error("network down"));

    const { store } = renderImport();
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(warn).toHaveBeenCalledTimes(1);
    expect(entryOf(store.getState())?.legacyId).toBeUndefined();
    await act(() => jest.advanceTimersByTimeAsync(30_000));
    expect(importRemoteAccount).toHaveBeenCalledTimes(1);

    await act(() => jest.advanceTimersByTimeAsync(30_000));
    expect(importRemoteAccount).toHaveBeenCalledTimes(2);
    expect(store.getState().accounts).toEqual([]);
    warn.mockRestore();
  });

  it("imports nothing while Ledger Sync does not run", async () => {
    const { store } = renderImport(false);

    expect(importRemoteAccount).not.toHaveBeenCalled();
    expect(entryOf(store.getState())?.legacyId).toBeUndefined();
  });
});
