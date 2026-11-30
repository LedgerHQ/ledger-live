import { createSelector, createSlice } from "@reduxjs/toolkit";
import { isAccountDataReceived } from "@domain/entity-account-data";
import type { AccountUUID } from "@domain/entity-account";
import { AmountStrSchema, type AmountStr } from "@domain/entity-account-balance";
import {
  initialAccountStakingState,
  type AccountStaking,
  type AccountStakingPosition,
  type AccountStakingState,
} from "./schema";

export type AccountStakingSummary = Readonly<{
  delegated: AmountStr;
  activating: AmountStr;
  unbonding: AmountStr;
  withdrawable: AmountStr;
  inactive: AmountStr;
  pendingRewards: AmountStr;
}>;

const isInheritedKey = (key: string) => key in Object.prototype;

const addAmount = (total: bigint, value?: string): bigint =>
  value === undefined ? total : total + BigInt(value);

const toAmountStr = (value: bigint): AmountStr => AmountStrSchema.parse(value.toString());

function summarizePositions(positions: readonly AccountStakingPosition[]): AccountStakingSummary {
  let delegated = 0n;
  let activating = 0n;
  let unbonding = 0n;
  let withdrawable = 0n;
  let inactive = 0n;
  let pendingRewards = 0n;

  for (const position of positions) {
    pendingRewards = addAmount(pendingRewards, position.pendingRewards);

    if (
      position.activeAmount !== undefined ||
      position.inactiveAmount !== undefined ||
      position.withdrawableAmount !== undefined
    ) {
      if (position.state === "active" || position.state === "activating") {
        delegated = addAmount(delegated, position.amount);
      }
      inactive = addAmount(inactive, position.inactiveAmount);
      withdrawable = addAmount(withdrawable, position.withdrawableAmount);
      if (position.state === "activating") activating = addAmount(activating, position.amount);
      if (position.state === "deactivating") unbonding = addAmount(unbonding, position.amount);
      continue;
    }

    switch (position.state) {
      case "active":
        delegated = addAmount(delegated, position.amount);
        break;
      case "activating":
        delegated = addAmount(delegated, position.amount);
        activating = addAmount(activating, position.amount);
        break;
      case "deactivating":
        unbonding = addAmount(unbonding, position.amount);
        break;
      case "withdrawable":
        withdrawable = addAmount(withdrawable, position.amount);
        break;
      case "inactive":
        inactive = addAmount(inactive, position.amount);
        break;
    }
  }

  return {
    delegated: toAmountStr(delegated),
    activating: toAmountStr(activating),
    unbonding: toAmountStr(unbonding),
    withdrawable: toAmountStr(withdrawable),
    inactive: toAmountStr(inactive),
    pendingRewards: toAmountStr(pendingRewards),
  };
}

const selectPositions = (
  state: AccountStakingState,
  accountUUID: AccountUUID,
): AccountStakingPosition[] | undefined =>
  isInheritedKey(accountUUID) ? undefined : state[accountUUID]?.positions;

const selectSummaryMemoized = createSelector(
  [selectPositions],
  (positions): AccountStakingSummary | undefined =>
    positions ? summarizePositions(positions) : undefined,
);

export const accountStakingSlice = createSlice({
  name: "accountStaking",
  initialState: initialAccountStakingState,
  reducers: {},
  selectors: {
    selectAccountStaking: (state, accountUUID: AccountUUID): AccountStaking | undefined =>
      isInheritedKey(accountUUID) ? undefined : state[accountUUID],
    selectAccountStakingPositions: selectPositions,
    selectAccountStakingSummary: selectSummaryMemoized,
  },
  extraReducers: builder => {
    builder.addMatcher(isAccountDataReceived("staking"), (state, { payload }) => {
      if (isInheritedKey(payload.accountUUID)) return;
      state[payload.accountUUID] = payload.data;
    });
  },
});

export const { selectAccountStaking, selectAccountStakingPositions, selectAccountStakingSummary } =
  accountStakingSlice.selectors;

export default accountStakingSlice.reducer;
