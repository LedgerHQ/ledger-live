import React, { type PropsWithChildren } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { accountDataExtra } from "@domain/api-account-data";
import { AccountIdSchema, accountsSlice, legacyAccountsSynced } from "@domain/entity-account";
import { AccountDataSourceIdSchema, accountDataSlice } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { accountExistenceSlice, type AccountExistence } from "@domain/entity-account-existence";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { useAccountExistenceToolProps } from "./useAccountExistenceToolProps";

const tron = mockAddressAccountDescriptor();
const tronUUID = computeAccountUUID(tron);

function setup(existence: AccountExistence | Error) {
  const readExistence = jest.fn(async () => {
    if (existence instanceof Error) throw existence;
    return existence;
  });
  const store = configureStore({
    reducer: {
      accountEntries: accountsSlice.reducer,
      accountExistence: accountExistenceSlice.reducer,
      accountData: accountDataSlice.reducer,
    },
    middleware: getDefault =>
      getDefault({
        thunk: {
          extraArgument: accountDataExtra([
            {
              id: AccountDataSourceIdSchema.parse("controlled"),
              supports: () => true,
              read: { accountExistence: readExistence },
            },
          ]),
        },
      }),
  });
  store.dispatch(
    legacyAccountsSynced([
      { accountUUID: tronUUID, descriptor: tron, legacyId: AccountIdSchema.parse("trx") },
    ]),
  );
  const wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>{children}</Provider>
  );
  const { result } = renderHook(() => useAccountExistenceToolProps(), { wrapper });
  return { result, readExistence };
}

describe("useAccountExistenceToolProps", () => {
  it("lists every account, unread", () => {
    const { result, readExistence } = setup({ used: true });
    expect(result.current.accounts).toEqual([
      expect.objectContaining({ accountUUID: tronUUID, reading: false, used: undefined }),
    ]);
    expect(readExistence).not.toHaveBeenCalled();
  });

  it("reads whether the account was used, and the source", async () => {
    const { result } = setup({ used: false });
    act(() => result.current.onReadAll());
    await waitFor(() => expect(result.current.accounts[0].used).toBe(false));
    expect(result.current.accounts[0]).toMatchObject({ reading: false, sourceId: "controlled" });
  });

  it("shows the error of a failed read", async () => {
    const { result } = setup(new Error("down"));
    act(() => result.current.onRead(tronUUID));
    await waitFor(() => expect(result.current.accounts[0].error).toBe("Error: down"));
  });
});
