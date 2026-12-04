import React, { type PropsWithChildren } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { accountDataExtra } from "@domain/api-account-data";
import { AccountIdSchema, accountsSlice, legacyAccountsSynced } from "@domain/entity-account";
import { AccountDataSourceIdSchema, accountDataSlice } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { accountExistenceSlice, type AccountExistence } from "@domain/entity-account-existence";
import {
  accountGateSlice,
  type AccountGateResult,
  type AssetGateResult,
} from "@domain/entity-account-gate";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { useAccountStatusToolProps } from "./useAccountStatusToolProps";

const stellar = mockAddressAccountDescriptor();
const stellarUUID = computeAccountUUID(stellar);
const USDC = "stellar/asset/USDC:GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";

type Answers = {
  existence?: AccountExistence | Error;
  gate?: AccountGateResult | Error;
  assets?: Record<string, AssetGateResult | Error>;
};

function setup({ existence, gate, assets = {} }: Answers) {
  const store = configureStore({
    reducer: {
      accountEntries: accountsSlice.reducer,
      accountExistence: accountExistenceSlice.reducer,
      accountGate: accountGateSlice.reducer,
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
                accountExistence: async () => {
                  if (!existence || existence instanceof Error) {
                    throw existence ?? new Error("none");
                  }
                  return existence;
                },
                accountGate: async () => {
                  if (!gate || gate instanceof Error) throw gate ?? new Error("none");
                  return gate;
                },
                assetGate: async (_target, query) => {
                  const assetGate = query && assets[query.assetId];
                  if (!query || !assetGate || assetGate instanceof Error) {
                    throw assetGate ?? new Error("none");
                  }
                  return { assetId: query.assetId, ...assetGate };
                },
              },
            },
          ]),
        },
      }),
  });
  store.dispatch(
    legacyAccountsSynced([
      { accountUUID: stellarUUID, descriptor: stellar, legacyId: AccountIdSchema.parse("xlm") },
    ]),
  );
  const wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>{children}</Provider>
  );
  return renderHook(() => useAccountStatusToolProps(), { wrapper }).result;
}

describe("useAccountStatusToolProps", () => {
  it("lists every account, unread, with no asset", () => {
    const result = setup({});
    expect(result.current.accounts).toEqual([
      expect.objectContaining({ accountUUID: stellarUUID, reading: false, used: undefined }),
    ]);
    expect(result.current.accounts[0].assets).toEqual([]);
  });

  it("reads the account: used, its gate and send gate, and the source", async () => {
    const result = setup({ existence: { used: false }, gate: { gate: { type: "onboarding" } } });
    act(() => result.current.onReadAll());
    await waitFor(() => expect(result.current.accounts[0].used).toBe(false));
    expect(result.current.accounts[0]).toMatchObject({
      reading: false,
      sourceId: "controlled",
      gate: "onboarding",
      sendGate: "onboarding",
    });
  });

  it("reads an asset typed in: its gate, and the receive gate with the account's", async () => {
    const result = setup({
      existence: { used: true },
      gate: { gate: null },
      assets: { [USDC]: { gate: { type: "activation" } } },
    });
    act(() => result.current.onRead(stellarUUID));
    await waitFor(() => expect(result.current.accounts[0].used).toBe(true));
    act(() => result.current.onReadAsset(stellarUUID, USDC));
    await waitFor(() => expect(result.current.accounts[0].assets[0]?.gate).toBeDefined());
    expect(result.current.accounts[0].assets).toEqual([
      expect.objectContaining({
        assetId: USDC,
        gate: "activation",
        receiveGate: "activation",
        sourceId: "controlled",
      }),
    ]);
  });

  it("keeps a failed asset read listed with its error", async () => {
    const result = setup({ assets: { [USDC]: new Error("not a token") } });
    act(() => result.current.onReadAsset(stellarUUID, USDC));
    await waitFor(() =>
      expect(result.current.accounts[0].assets[0]?.error).toBe("Error: not a token"),
    );
    expect(result.current.accounts[0].assets[0]).toMatchObject({ assetId: USDC, gate: undefined });
  });

  it("shows the error of a failed account read", async () => {
    const result = setup({ existence: new Error("down"), gate: { gate: null } });
    act(() => result.current.onRead(stellarUUID));
    await waitFor(() => expect(result.current.accounts[0].error).toBe("Error: down"));
  });
});
