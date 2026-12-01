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

/** Overlapping views, not a partition: `delegated` includes `activating`, and stake-account sub-amounts (`inactive`, `withdrawable`) overlap `delegated` and `unbonding`. */
export type AccountStakingSummary = Readonly<{
  delegated: AmountStr;
  activating: AmountStr;
  unbonding: AmountStr;
  withdrawable: AmountStr;
  inactive: AmountStr;
  pendingRewards: AmountStr;
}>;

const isInheritedKey = (key: string) => key in Object.prototype;

const toBigInt = (value: AmountStr | undefined): bigint =>
  value === undefined ? 0n : BigInt(value);

const toAmountStr = (value: bigint): AmountStr => AmountStrSchema.parse(value.toString());

const hasSubAmounts = (position: AccountStakingPosition): boolean =>
  position.activeAmount !== undefined ||
  position.inactiveAmount !== undefined ||
  position.withdrawableAmount !== undefined;

function summarizePositions(positions: readonly AccountStakingPosition[]): AccountStakingSummary {
  const total = {
    delegated: 0n,
    activating: 0n,
    unbonding: 0n,
    withdrawable: 0n,
    inactive: 0n,
    pendingRewards: 0n,
  };

  for (const position of positions) {
    const { state } = position;
    const amount = BigInt(position.amount);

    total.pendingRewards += toBigInt(position.pendingRewards);
    if (state === "active" || state === "activating") total.delegated += amount;
    if (state === "activating") total.activating += amount;
    if (state === "deactivating") total.unbonding += amount;

    if (hasSubAmounts(position)) {
      total.inactive += toBigInt(position.inactiveAmount);
      total.withdrawable += toBigInt(position.withdrawableAmount);
    } else {
      if (state === "inactive") total.inactive += amount;
      if (state === "withdrawable") total.withdrawable += amount;
    }
  }

  return {
    delegated: toAmountStr(total.delegated),
    activating: toAmountStr(total.activating),
    unbonding: toAmountStr(total.unbonding),
    withdrawable: toAmountStr(total.withdrawable),
    inactive: toAmountStr(total.inactive),
    pendingRewards: toAmountStr(total.pendingRewards),
  };
}

const ownEntry = <T>(record: Partial<Record<string, T>>, key: string): T | undefined =>
  Object.hasOwn(record, key) ? record[key] : undefined;

export const accountStakingSlice = createSlice({
  name: "accountStaking",
  initialState: initialAccountStakingState,
  reducers: {},
  selectors: {
    selectAccountStaking: (state, accountUUID: AccountUUID): AccountStaking | undefined =>
      ownEntry(state, accountUUID),
    selectAccountStakingPositions: (
      state,
      accountUUID: AccountUUID,
    ): AccountStakingPosition[] | undefined => ownEntry(state, accountUUID)?.positions,
    selectAccountStakingSummary: createSelector(
      [(state: AccountStakingState, accountUUID: AccountUUID) => ownEntry(state, accountUUID)],
      (staking): AccountStakingSummary | undefined =>
        staking ? summarizePositions(staking.positions) : undefined,
    ),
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
