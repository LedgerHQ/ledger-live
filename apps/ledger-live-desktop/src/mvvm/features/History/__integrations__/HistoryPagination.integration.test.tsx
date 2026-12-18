import React from "react";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { selectAccountDataStatus } from "@domain/entity-account-data";
import type { AccountDataSource, AccountTarget } from "@domain/api-account-data";
import type { AccountOperationsQuery } from "@domain/entity-account-operation";
import { render, screen, waitFor } from "tests/testSetup";
import { connectAccounts } from "~/config/account-data-setup";
import dbMiddleware from "~/renderer/middlewares/db";
import type { State } from "~/renderer/reducers";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";
import createStore from "~/state-manager/configureStore";
import History from "../index";

let mockPageSize = Number.POSITIVE_INFINITY;
const mockOperationReadCursors: (string | undefined)[] = [];

jest.mock("@ledgerhq/live-common/account-data/full-sync/syncLegacyAccount", () => ({
  syncLegacyAccount: () => Promise.resolve(),
}));

jest.mock("@ledgerhq/live-common/account-data/full-sync/createFullSyncSource", () => {
  const actual = jest.requireActual(
    "@ledgerhq/live-common/account-data/full-sync/createFullSyncSource",
  );
  return {
    ...actual,
    createFullSyncSource: (...args: unknown[]) => {
      const source: AccountDataSource = actual.createFullSyncSource(...args);
      const readAllOperations = source.read!.operations!;
      return {
        ...source,
        read: {
          ...source.read,
          operations: async (target: AccountTarget, query: AccountOperationsQuery | undefined) => {
            mockOperationReadCursors.push(target.cursor);
            const { operations } = await readAllOperations({ ...target, cursor: undefined }, query);
            const start = target.cursor === undefined ? 0 : Number(target.cursor);
            const end = start + mockPageSize;
            return end < operations.length
              ? { operations: operations.slice(start, end), nextCursor: String(end) }
              : { operations: operations.slice(start) };
          },
        },
      };
    },
  };
});

jest.mock("@tanstack/react-virtual", () => ({
  ...jest.requireActual("@tanstack/react-virtual"),
  useVirtualizer: (opts: { count: number; estimateSize: (i: number) => number }) => {
    const items = Array.from({ length: opts.count }, (_, i) => {
      const size = opts.estimateSize(i);
      return { index: i, start: 0, end: size, size, key: i, lane: 0 };
    });
    return {
      getVirtualItems: () => items,
      getTotalSize: () => items.reduce((sum, item) => sum + item.size, 0),
      measureElement: () => {},
      scrollToIndex: () => {},
    };
  },
}));

const accounts = [
  genAccount("history-pagination-a", {
    currency: getCryptoCurrencyById("ethereum"),
    operationsSize: 12,
    subAccountsCount: 0,
  }),
  genAccount("history-pagination-b", {
    currency: getCryptoCurrencyById("ethereum"),
    operationsSize: 9,
    subAccountsCount: 0,
  }),
];

function renderHistory() {
  const store = createStore({
    state: { accounts, settings: AFTER_ONBOARDING_STATE } as State,
    dbMiddleware,
    fetchRemoteFlags: null,
  });
  connectAccounts(store);
  return render(<History />, { store });
}

function rowIds(): string[] {
  return screen.queryAllByTestId(/^history-operation-row-/).map(row => row.dataset.testid ?? "");
}

function hasNextPage(state: State): boolean {
  return state.accountEntries.ids.some(
    accountUUID =>
      selectAccountDataStatus(state, "operations", accountUUID)?.nextCursor !== undefined,
  );
}

async function settledRowIds(store: { getState: () => State }): Promise<string[]> {
  await waitFor(() => {
    expect(rowIds().length).toBeGreaterThan(0);
    expect(hasNextPage(store.getState())).toBe(false);
  });
  return rowIds();
}

describe("History pagination", () => {
  beforeEach(() => {
    mockOperationReadCursors.length = 0;
  });

  it("should show the same rows, in the same order, from pages as from a single read", async () => {
    mockPageSize = Number.POSITIVE_INFINITY;
    const single = renderHistory();
    const singleReadRows = await settledRowIds(single.store);
    expect(mockOperationReadCursors.every(cursor => cursor === undefined)).toBe(true);
    single.unmount();

    mockPageSize = 4;
    const paged = renderHistory();
    const pagedRows = await settledRowIds(paged.store);

    expect(mockOperationReadCursors.some(cursor => cursor !== undefined)).toBe(true);
    expect(pagedRows).toEqual(singleReadRows);
  });
});
