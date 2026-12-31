import React, { type PropsWithChildren } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { accountDataExtra } from "@domain/api-account-data";
import { AccountIdSchema, accountsSlice, legacyAccountsSynced } from "@domain/entity-account";
import {
  AccountDataSourceIdSchema,
  accountDataQueryKey,
  accountDataSlice,
} from "@domain/entity-account-data";
import {
  mockAddressAccountDescriptor,
  mockUtxoAccountDescriptor,
} from "@domain/entity-account-descriptor/schema.mock";
import {
  accountOperationsSlice,
  type AccountOperationsPage,
  type AccountOperationsQuery,
} from "@domain/entity-account-operation";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { FiatCurrencyTickerSchema } from "@domain/entity-currency-fiat";
import { mockAccountOperation } from "@domain/entity-account-operation/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { useAccountOperationToolProps } from "./useAccountOperationToolProps";

const ethereum = mockAddressAccountDescriptor();
const bitcoin = mockUtxoAccountDescriptor();
const ethereumUUID = computeAccountUUID(ethereum);
const bitcoinUUID = computeAccountUUID(bitcoin);

function deferred() {
  const handle: {
    resolve?: (page: AccountOperationsPage) => void;
    reject?: (e: Error) => void;
  } = {};
  const promise = new Promise<AccountOperationsPage>((resolve, reject) => {
    handle.resolve = resolve;
    handle.reject = reject;
  });
  return {
    promise,
    resolve: (page: AccountOperationsPage) => handle.resolve?.(page),
    reject: (error: Error) => handle.reject?.(error),
  };
}

function setup() {
  const reads: {
    accountUUID: string;
    cursor?: string;
    query?: AccountOperationsQuery;
    call: ReturnType<typeof deferred>;
  }[] = [];
  const store = configureStore({
    reducer: {
      accountEntries: accountsSlice.reducer,
      accountOperations: accountOperationsSlice.reducer,
      accountData: accountDataSlice.reducer,
    },
    middleware: getDefault =>
      getDefault({
        thunk: {
          extraArgument: accountDataExtra([
            {
              id: AccountDataSourceIdSchema.parse("controlled"),
              supports: () => true,
              read: {
                operations: async ({ accountUUID, cursor }, query) => {
                  const call = deferred();
                  reads.push({ accountUUID, cursor, query, call });
                  return call.promise;
                },
              },
            },
          ]),
        },
      }),
  });
  store.dispatch(
    legacyAccountsSynced([
      { accountUUID: ethereumUUID, descriptor: ethereum, legacyId: AccountIdSchema.parse("eth") },
      { accountUUID: bitcoinUUID, descriptor: bitcoin, legacyId: AccountIdSchema.parse("btc") },
    ]),
  );
  const wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>{children}</Provider>
  );
  const { result } = renderHook(() => useAccountOperationToolProps("USD"), { wrapper });
  /** The no-query window of the `index`th account. */
  const head = (index: number) => result.current.accounts[index].windows[0];
  return { result, reads, head };
}

describe("useAccountOperationToolProps", () => {
  it("lists every account, unread", () => {
    const { result } = setup();
    expect(result.current.accounts).toEqual([
      expect.objectContaining({
        accountUUID: ethereumUUID,
        windows: [expect.objectContaining({ queryKey: "", reading: false, hasMore: false })],
      }),
      expect.objectContaining({
        accountUUID: bitcoinUUID,
        windows: [expect.objectContaining({ rows: undefined, readAt: undefined })],
      }),
    ]);
  });

  it("reads one account, pending then answered with its rows and source", async () => {
    const { result, reads, head } = setup();
    act(() => result.current.onRead(ethereumUUID, ""));
    await waitFor(() => expect(head(0).reading).toBe(true));
    expect(reads.map(r => r.accountUUID)).toEqual([ethereumUUID]);

    await act(async () =>
      reads[0].call.resolve({
        operations: [
          mockAccountOperation({ id: "pending", confirmed: false, value: "1500000000000000000" }),
          mockAccountOperation({ id: "child", parentId: "pending", hasFailed: true }),
        ],
      }),
    );
    await waitFor(() => expect(head(0).reading).toBe(false));
    expect(head(0)).toEqual(
      expect.objectContaining({
        sourceId: "controlled",
        hasMore: false,
        error: undefined,
        rows: [
          expect.objectContaining({
            id: "pending",
            value: "1.5 ETH",
            pending: true,
            failed: false,
            child: false,
          }),
          expect.objectContaining({ id: "child", pending: false, failed: true, child: true }),
        ],
      }),
    );
  });

  it("reads the next page with the cursor of the last one, appending its rows", async () => {
    const { result, reads, head } = setup();
    act(() => result.current.onRead(ethereumUUID, ""));
    await waitFor(() => expect(reads).toHaveLength(1));
    await act(async () =>
      reads[0].call.resolve({ operations: [mockAccountOperation()], nextCursor: "page-2" }),
    );
    await waitFor(() => expect(head(0).hasMore).toBe(true));

    act(() => result.current.onReadMore(ethereumUUID, ""));
    await waitFor(() => expect(reads).toHaveLength(2));
    expect(reads[1].cursor).toBe("page-2");
    await act(async () =>
      reads[1].call.resolve({ operations: [mockAccountOperation({ id: "op-2" })] }),
    );
    await waitFor(() => expect(head(0).hasMore).toBe(false));
    expect(head(0).rows?.map(row => row.id)).toEqual(["op-1", "op-2"]);
  });

  it("shows the error of a failed read", async () => {
    const { result, reads, head } = setup();
    act(() => result.current.onRead(ethereumUUID, ""));
    await waitFor(() => expect(reads).toHaveLength(1));
    await act(async () => reads[0].call.reject(new Error("down")));
    await waitFor(() => expect(head(0).error).toBe("Error: down"));
  });

  it("reads every account on read all", async () => {
    const { result, reads } = setup();
    act(() => result.current.onReadAll({}));
    await waitFor(() => expect(reads).toHaveLength(2));
    expect(reads.map(r => r.accountUUID).sort()).toEqual([ethereumUUID, bitcoinUUID].sort());
  });

  it("reads one account only on read account", async () => {
    const { result, reads } = setup();
    act(() => result.current.onReadAccount(bitcoinUUID, { limit: 5 }));
    await waitFor(() => expect(reads).toHaveLength(1));
    expect(reads[0].accountUUID).toBe(bitcoinUUID);
    expect(reads[0].query).toEqual({ limit: 5 });
  });

  it("reads a window valued in the app's fiat, labelled by it, with each row's countervalue", async () => {
    const { result, reads } = setup();
    const query = { countervalue: FiatCurrencyTickerSchema.parse("USD") };
    act(() => result.current.onReadAll({ countervalue: true }));
    await waitFor(() => expect(reads).toHaveLength(2));
    expect(reads.map(r => r.query)).toEqual([query, query]);
    const ethereumRead = reads.find(r => r.accountUUID === ethereumUUID);
    await act(async () =>
      ethereumRead?.call.resolve({
        operations: [mockAccountOperation({ countervalues: { USD: "1234" } })],
      }),
    );
    const valued = () => result.current.accounts[0].windows[1];
    await waitFor(() =>
      expect(valued()?.rows).toEqual([expect.objectContaining({ countervalues: ["$12.34"] })]),
    );
    expect(valued().label).toBe("in USD");
  });

  it("lists the window of each query read, reading it again and paging it with its query", async () => {
    const { result, reads } = setup();
    const query = { limit: 50 };
    const queryKey = accountDataQueryKey(query);
    act(() => result.current.onReadAll(query));
    await waitFor(() => expect(reads).toHaveLength(2));
    expect(reads.map(r => r.query)).toEqual([query, query]);
    const ethereumRead = reads.find(r => r.accountUUID === ethereumUUID);
    await act(async () =>
      ethereumRead?.call.resolve({
        operations: [mockAccountOperation()],
        nextCursor: "page-2",
      }),
    );
    const filtered = () => result.current.accounts[0].windows[1];
    await waitFor(() => expect(filtered()?.hasMore).toBe(true));
    expect(
      result.current.accounts[0].windows.map(({ queryKey: key, label }) => [key, label]),
    ).toEqual([
      ["", "default"],
      [queryKey, "limit 50"],
    ]);
    expect(filtered().rows).toEqual([expect.objectContaining({ id: "op-1" })]);

    act(() => result.current.onReadMore(ethereumUUID, queryKey));
    await waitFor(() => expect(reads).toHaveLength(3));
    expect(reads[2]).toEqual(expect.objectContaining({ cursor: "page-2", query }));
  });

  it("reads a window filtered on an asset, labelled by it, and pages it with its filter", async () => {
    const { result, reads } = setup();
    const query = { filterAsset: CryptoOrTokenCurrencyIdSchema.parse("ethereum") };
    const queryKey = accountDataQueryKey(query);
    act(() => result.current.onReadAll({ filterAsset: "ethereum" }));
    await waitFor(() => expect(reads).toHaveLength(2));
    expect(reads.map(r => r.query)).toEqual([query, query]);
    const ethereumRead = reads.find(r => r.accountUUID === ethereumUUID);
    await act(async () =>
      ethereumRead?.call.resolve({ operations: [mockAccountOperation()], nextCursor: "page-2" }),
    );
    await waitFor(() => expect(result.current.accounts[0].windows[1]?.hasMore).toBe(true));
    expect(result.current.accounts[0].windows[1].label).toBe("filter ethereum");

    act(() => result.current.onReadMore(ethereumUUID, queryKey));
    await waitFor(() => expect(reads).toHaveLength(3));
    expect(reads[2]).toEqual(expect.objectContaining({ cursor: "page-2", query }));
  });
});
