import React, { type PropsWithChildren } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { accountDataExtra } from "@domain/api-account-data";
import { AccountIdSchema, accountsSlice, legacyAccountsSynced } from "@domain/entity-account";
import { AccountDataSourceIdSchema, accountDataSlice } from "@domain/entity-account-data";
import {
  mockAddressAccountDescriptor,
  mockUtxoAccountDescriptor,
} from "@domain/entity-account-descriptor/schema.mock";
import { accountStakingSlice, type AccountStaking } from "@domain/entity-account-staking";
import {
  mockAccountRedelegation,
  mockAccountStaking,
  mockAccountStakingPosition,
} from "@domain/entity-account-staking/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { useAccountStakingToolProps } from "./useAccountStakingToolProps";

const ethereum = mockAddressAccountDescriptor();
const bitcoin = mockUtxoAccountDescriptor();
const ethereumUUID = computeAccountUUID(ethereum);
const bitcoinUUID = computeAccountUUID(bitcoin);

function deferred() {
  const handle: { resolve?: (data: AccountStaking) => void; reject?: (error: Error) => void } = {};
  const promise = new Promise<AccountStaking>((resolve, reject) => {
    handle.resolve = resolve;
    handle.reject = reject;
  });
  return {
    promise,
    resolve: (data: AccountStaking) => handle.resolve?.(data),
    reject: (error: Error) => handle.reject?.(error),
  };
}

function setup() {
  const reads: { accountUUID: string; call: ReturnType<typeof deferred> }[] = [];
  const store = configureStore({
    reducer: {
      accountEntries: accountsSlice.reducer,
      accountStaking: accountStakingSlice.reducer,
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
                staking: async ({ accountUUID }) => {
                  const call = deferred();
                  reads.push({ accountUUID, call });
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
  const { result } = renderHook(() => useAccountStakingToolProps(), { wrapper });
  return { result, reads };
}

describe("useAccountStakingToolProps", () => {
  it("lists every account as unread initially", () => {
    const { result } = setup();
    expect(result.current.accounts).toEqual([
      expect.objectContaining({
        accountUUID: ethereumUUID,
        reading: false,
        summary: undefined,
        positions: undefined,
        readAt: undefined,
      }),
      expect.objectContaining({
        accountUUID: bitcoinUUID,
        reading: false,
        summary: undefined,
      }),
    ]);
  });

  it("reads one account, formatting summary, positions, redelegations, and allows forced reread", async () => {
    const { result, reads } = setup();
    act(() => result.current.onRead(ethereumUUID));
    await waitFor(() => expect(result.current.accounts[0].reading).toBe(true));
    expect(reads.map(r => r.accountUUID)).toEqual([ethereumUUID]);

    await act(async () =>
      reads[0].call.resolve(
        mockAccountStaking({
          positions: [
            mockAccountStakingPosition({
              id: "pos-1",
              assetId: "solana",
              validatorName: "Ledger",
              state: "active",
              amount: "1000000000",
              pendingRewards: "500000000",
              actions: ["undelegate"],
            }),
          ],
          redelegations: [
            mockAccountRedelegation({
              amount: "250000000",
              completionDate: "2026-12-20T00:00:00.000Z",
            }),
          ],
        }),
      ),
    );

    await waitFor(() => expect(result.current.accounts[0].reading).toBe(false));
    expect(result.current.accounts[0]).toEqual(
      expect.objectContaining({
        sourceId: "controlled",
        error: undefined,
        summary: expect.objectContaining({
          delegated: "1\u00a0SOL",
          pendingRewards: "0.5\u00a0SOL",
        }),
        positions: [
          expect.objectContaining({
            id: "pos-1",
            validator: "Ledger",
            state: "active",
            amount: "1\u00a0SOL",
            pendingRewards: "0.5\u00a0SOL",
            actions: ["undelegate"],
          }),
        ],
        redelegations: [
          expect.objectContaining({
            amount: "0.25\u00a0SOL",
            completionDate: "2026-12-20T00:00:00.000Z",
          }),
        ],
      }),
    );

    act(() => result.current.onRead(ethereumUUID));
    await waitFor(() => expect(reads).toHaveLength(2));
  });

  it("handles empty staking snapshots and read failures across onReadAll", async () => {
    const { result, reads } = setup();
    act(() => result.current.onReadAll());
    await waitFor(() => expect(reads).toHaveLength(2));

    await act(async () => {
      reads[0].call.resolve({ positions: [], redelegations: [] });
      reads[1].call.reject(new Error("rpc timeout"));
    });

    await waitFor(() => expect(result.current.accounts[0].reading).toBe(false));
    expect(result.current.accounts[0].positions).toEqual([]);
    expect(result.current.accounts[1].error).toBe("Error: rpc timeout");
  });
});
