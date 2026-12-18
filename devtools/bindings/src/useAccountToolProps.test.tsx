import React, { type PropsWithChildren } from "react";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { AccountIdSchema, accountsSlice, legacyAccountsSynced } from "@domain/entity-account";
import { serializeAccountDescriptor } from "@domain/entity-account-descriptor";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { useAccountToolProps } from "./useAccountToolProps";

describe("useAccountToolProps", () => {
  it("lists each account with its name, its serialized descriptor and its UUID", () => {
    const named = mockAddressAccountDescriptor();
    const accountUUID = computeAccountUUID(named);
    const store = configureStore({ reducer: { accountEntries: accountsSlice.reducer } });
    store.dispatch(
      legacyAccountsSynced([
        { accountUUID, descriptor: named, legacyId: AccountIdSchema.parse("eth") },
      ]),
    );
    const wrapper = ({ children }: PropsWithChildren) => (
      <Provider store={store}>{children}</Provider>
    );
    const tools = {
      balance: {
        accounts: [],
        onRead: jest.fn(),
        onReadAll: jest.fn(),
        onReadOperations: jest.fn(),
      },
      staking: { accounts: [], onRead: jest.fn(), onReadAll: jest.fn() },
      operation: {
        accounts: [],
        assetIds: [],
        fiat: "USD",
        onRead: jest.fn(),
        onReadMore: jest.fn(),
        onReadAll: jest.fn(),
        onReadAccount: jest.fn(),
      },
      balanceHistory: {
        ranges: [],
        range: "day",
        onRangeChange: jest.fn(),
        accounts: [],
        onRead: jest.fn(),
        onReadAll: jest.fn(),
        fiat: "USD",
        countervalue: false,
        onCountervalueChange: jest.fn(),
      },
      receive: { accounts: [], onRead: jest.fn(), onReadAll: jest.fn() },
      existence: { accounts: [], onRead: jest.fn(), onReadAll: jest.fn() },
      gate: { accounts: [], onRead: jest.fn(), onReadAll: jest.fn(), onReadAsset: jest.fn() },
    };
    const name = {
      names: [{ key: "k", legacyId: "eth", accountUUID, name: "Savings", isDefault: false }],
      nameOf: () => undefined,
    };
    const { result } = renderHook(() => useAccountToolProps({ name, ...tools }), { wrapper });
    expect(result.current.accounts).toEqual([
      { accountUUID, descriptor: serializeAccountDescriptor(named), name: "Savings" },
    ]);
    expect(result.current.balance).toBe(tools.balance);
  });
});
