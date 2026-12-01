import { useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import type { DevToolsConfig } from "@devtools/registry";
import { fetchAccountData } from "@domain/api-account-data";
import { accountsSlice, type AccountsState } from "@domain/entity-account";
import { accountDataQueryKey, type AccountDataRootState } from "@domain/entity-account-data";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import {
  accountStakingSlice,
  type AccountStakingPosition,
  type AccountStakingState,
} from "@domain/entity-account-staking";
import { formatAmount, useAssetUnits } from "./useAssetUnits";

type AccountStakingToolProps = Extract<DevToolsConfig[number], { id: "account-staking" }>["config"];

/** Both apps mount the accounts slice at `accountEntries`. */
type State = AccountDataRootState & {
  accountStaking: AccountStakingState;
  accountEntries: AccountsState;
};

type Dispatch = ThunkDispatch<State, unknown, UnknownAction>;

const { selectAccountEntries } = accountsSlice.getSelectors((state: State) => state.accountEntries);
const { selectAccountStakingSummary } = accountStakingSlice.getSelectors(
  (state: State) => state.accountStaking,
);

export function useAccountStakingToolProps(): AccountStakingToolProps {
  const dispatch = useDispatch<Dispatch>();
  const entries = useSelector(selectAccountEntries);
  const stakingByAccount = useSelector((state: State) => state.accountStaking);
  const statuses = useSelector((state: State) => state.accountData.staking);

  const assetIds = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of entries) {
      ids.add(entry.descriptor.network);
      for (const pos of stakingByAccount[entry.accountUUID]?.positions ?? []) {
        ids.add(pos.assetId);
      }
    }
    return [...ids];
  }, [entries, stakingByAccount]);
  const unitOf = useAssetUnits(assetIds, dispatch);

  const read = useCallback(
    (descriptor: AccountDescriptor) =>
      dispatch(fetchAccountData("staking", descriptor, { maxAge: 0 })),
    [dispatch],
  );

  const descriptors = useMemo(
    () => new Map<string, AccountDescriptor>(entries.map(e => [e.accountUUID, e.descriptor])),
    [entries],
  );

  const onRead = useCallback(
    (accountUUID: string) => {
      const descriptor = descriptors.get(accountUUID);
      if (descriptor) read(descriptor);
    },
    [descriptors, read],
  );

  const onReadAll = useCallback(() => descriptors.forEach(read), [descriptors, read]);

  const accounts = useMemo(() => {
    const toPosition = (position: AccountStakingPosition) => {
      const unit = unitOf(position.assetId);
      return {
        id: position.id,
        assetId: position.assetId,
        validator: position.validatorName ?? position.validatorAddress,
        state: position.state,
        amount: formatAmount(unit, position.amount),
        pendingRewards:
          position.pendingRewards && position.pendingRewards !== "0"
            ? formatAmount(unit, position.pendingRewards)
            : undefined,
        actions: position.actions,
        completionDate: position.completionDate,
      };
    };

    const sliceState = { accountStaking: stakingByAccount } as State;

    return entries.map(({ accountUUID, descriptor }) => {
      const status = statuses?.[accountUUID]?.[accountDataQueryKey(undefined)];
      const staking = stakingByAccount[accountUUID];
      const rawSummary = selectAccountStakingSummary(sliceState, accountUUID);
      const nativeUnit = unitOf(staking?.positions[0]?.assetId ?? descriptor.network);
      const summary = rawSummary
        ? {
            delegated: formatAmount(nativeUnit, rawSummary.delegated),
            activating: formatAmount(nativeUnit, rawSummary.activating),
            unbonding: formatAmount(nativeUnit, rawSummary.unbonding),
            withdrawable: formatAmount(nativeUnit, rawSummary.withdrawable),
            inactive: formatAmount(nativeUnit, rawSummary.inactive),
            pendingRewards: formatAmount(nativeUnit, rawSummary.pendingRewards),
          }
        : undefined;

      return {
        accountUUID,
        descriptor: JSON.stringify(descriptor, null, 2),
        reading: status?.request !== undefined,
        error: status?.error && `${status.error.name}: ${status.error.message}`,
        sourceId: status?.sourceId,
        readAt: status?.readAt,
        summary,
        positions: staking?.positions.map(toPosition),
        redelegations: staking?.redelegations.map(redelegation => ({
          ...redelegation,
          amount: formatAmount(nativeUnit, redelegation.amount),
        })),
      };
    });
  }, [entries, statuses, stakingByAccount, unitOf]);

  return { accounts, onRead, onReadAll };
}
