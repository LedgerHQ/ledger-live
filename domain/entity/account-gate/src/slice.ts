import { createSelector, createSlice } from "@reduxjs/toolkit";
import { isAccountDataReceived } from "@domain/entity-account-data";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import type { AccountUUID } from "@domain/entity-account";
import {
  initialAccountGateState,
  type AccountGateResult,
  type AccountGates,
  type AccountGateState,
  type AssetGateResult,
} from "./schema";

const empty = (): AccountGates => ({ assets: {} });

/** Keys come from action payloads: one inherited from `Object.prototype` is never a record entry. */
const isInheritedKey = (key: string) => key in Object.prototype;

const entry = <T>(record: Partial<Record<string, T>>, key: string): T | undefined =>
  isInheritedKey(key) ? undefined : record[key];

export const accountGateSlice = createSlice({
  name: "accountGate",
  initialState: initialAccountGateState,
  reducers: {},
  selectors: {
    selectAccountGate: createSelector(
      [(state: AccountGateState, accountUUID: AccountUUID) => entry(state, accountUUID)?.account],
      (stored): AccountGateResult | undefined => stored && { gate: stored.gate },
    ),
    selectAssetGate: createSelector(
      [
        (state: AccountGateState, accountUUID: AccountUUID, assetId: CryptoOrTokenCurrencyId) => {
          const gates = entry(state, accountUUID);
          return gates && entry(gates.assets, assetId);
        },
      ],
      (stored): AssetGateResult | undefined => stored && { gate: stored.gate },
    ),
  },
  extraReducers: builder => {
    builder
      .addMatcher(isAccountDataReceived("accountGate"), (state, { payload }) => {
        const { accountUUID, data, revision } = payload;
        if (isInheritedKey(accountUUID)) return;
        const gates = state[accountUUID] ?? empty();
        if (gates.account && gates.account.revision > revision) return;
        state[accountUUID] = { ...gates, account: { revision, gate: data.gate } };
      })
      .addMatcher(isAccountDataReceived("assetGate"), (state, { payload }) => {
        const { accountUUID, data, revision } = payload;
        if (isInheritedKey(accountUUID) || isInheritedKey(data.assetId)) return;
        const gates = state[accountUUID] ?? empty();
        // Two reads may answer one asset: the older answer never wins.
        const stored = gates.assets[data.assetId];
        if (stored && stored.revision > revision) return;
        state[accountUUID] = {
          ...gates,
          assets: { ...gates.assets, [data.assetId]: { revision, gate: data.gate } },
        };
      });
  },
});

export const { selectAccountGate, selectAssetGate } = accountGateSlice.selectors;

export default accountGateSlice.reducer;
