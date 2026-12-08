import BigNumber from "bignumber.js";
import type {
  Account,
  StakingDelegation,
  StakingRedelegation,
  StakingResources,
  StakingUnbonding,
} from "@ledgerhq/types-live";
import { isStakingAccount } from "@ledgerhq/types-live";
import { AccountDataNotServedError } from "@domain/api-account-data";
import {
  AccountStakingSchema,
  type AccountStaking,
  type StakingAction,
  type StakingPositionState,
} from "@domain/entity-account-staking";
import { toAmount } from "./balance";

type LegacyStakePosition = {
  uid: string;
  delegate?: string;
  state: StakingPositionState;
  actions: StakingAction[];
  amount: BigNumber;
  amountRewarded?: BigNumber;
  stateUpdatedAt?: Date;
};

const toIsoDate = (date?: Date): string | undefined =>
  date && !Number.isNaN(date.getTime()) && date.getTime() > 0 ? date.toISOString() : undefined;

const delegationStateOf = (delegation: StakingDelegation): StakingPositionState =>
  delegation.status === "activating" ? "activating" : "active";

const isWithdrawable = (position: {
  withdrawableAmount?: BigNumber;
  canWithdraw?: boolean;
  status?: string;
}): boolean => {
  if (position.canWithdraw === false) return false;
  if (position.withdrawableAmount !== undefined) return position.withdrawableAmount.gt(0);
  return position.canWithdraw === true || position.status === "withdrawable";
};

const delegationActionsOf = (delegation: StakingDelegation): StakingAction[] => {
  const actions: StakingAction[] = [];
  const hasPositionSubAmounts =
    delegation.activeAmount !== undefined ||
    delegation.inactiveAmount !== undefined ||
    delegation.withdrawableAmount !== undefined;
  if (delegation.canStake && delegation.status === "unbonded") actions.push("delegate");
  if (
    delegation.canStake !== false &&
    (delegation.status !== "activating" || hasPositionSubAmounts)
  ) {
    actions.push("undelegate");
  }
  if (!hasPositionSubAmounts && delegation.pendingRewards.gt(0)) actions.push("claim_reward");
  if (isWithdrawable(delegation)) actions.push("withdraw");
  return actions;
};

const unbondingStateOf = (unbonding: StakingUnbonding): StakingPositionState =>
  unbonding.status === "withdrawable" ? "withdrawable" : "deactivating";

const unbondingActionsOf = (unbonding: StakingUnbonding): StakingAction[] => {
  const actions: StakingAction[] = [];
  if (unbonding.canStake) actions.push("delegate");
  if (isWithdrawable(unbonding)) actions.push("withdraw");
  return actions;
};

function fromStakingResources(currencyId: string, resources: StakingResources): AccountStaking {
  const delegations = resources.delegations.map((delegation, index) => ({
    id: delegation.positionId || `delegation-${delegation.validatorAddress}-${index}`,
    assetId: currencyId,
    ...(delegation.validatorAddress ? { validatorAddress: delegation.validatorAddress } : {}),
    ...(delegation.validatorId ? { validatorId: delegation.validatorId } : {}),
    ...(delegation.validatorName ? { validatorName: delegation.validatorName } : {}),
    state: delegationStateOf(delegation),
    actions: delegationActionsOf(delegation),
    amount: toAmount(delegation.amount),
    pendingRewards: toAmount(delegation.pendingRewards),
    ...(delegation.activeAmount !== undefined
      ? { activeAmount: toAmount(delegation.activeAmount) }
      : {}),
    ...(delegation.inactiveAmount !== undefined
      ? { inactiveAmount: toAmount(delegation.inactiveAmount) }
      : {}),
    ...(delegation.withdrawableAmount !== undefined
      ? { withdrawableAmount: toAmount(delegation.withdrawableAmount) }
      : {}),
    ...(delegation.lockedReserve !== undefined
      ? { lockedReserve: toAmount(delegation.lockedReserve) }
      : {}),
  }));

  const unbondings = resources.unbondings.map((unbonding, index) => {
    const completionDate = toIsoDate(unbonding.completionDate);
    return {
      id: unbonding.positionId || `unbonding-${unbonding.validatorAddress}-${index}`,
      assetId: currencyId,
      ...(unbonding.validatorAddress ? { validatorAddress: unbonding.validatorAddress } : {}),
      ...(unbonding.validatorId ? { validatorId: unbonding.validatorId } : {}),
      ...(unbonding.validatorName ? { validatorName: unbonding.validatorName } : {}),
      state: unbondingStateOf(unbonding),
      actions: unbondingActionsOf(unbonding),
      amount: toAmount(unbonding.amount),
      ...(completionDate ? { completionDate } : {}),
      ...(unbonding.withdrawId !== undefined ? { withdrawId: unbonding.withdrawId } : {}),
      ...(unbonding.activeAmount !== undefined
        ? { activeAmount: toAmount(unbonding.activeAmount) }
        : {}),
      ...(unbonding.inactiveAmount !== undefined
        ? { inactiveAmount: toAmount(unbonding.inactiveAmount) }
        : {}),
      ...(unbonding.withdrawableAmount !== undefined
        ? { withdrawableAmount: toAmount(unbonding.withdrawableAmount) }
        : {}),
      ...(unbonding.lockedReserve !== undefined
        ? { lockedReserve: toAmount(unbonding.lockedReserve) }
        : {}),
    };
  });

  const redelegations = resources.redelegations.flatMap((redelegation: StakingRedelegation) => {
    const completionDate = toIsoDate(redelegation.completionDate);
    if (!completionDate) return [];
    return [
      {
        validatorSrcAddress: redelegation.validatorSrcAddress,
        validatorDstAddress: redelegation.validatorDstAddress,
        amount: toAmount(redelegation.amount),
        completionDate,
      },
    ];
  });

  return AccountStakingSchema.parse({
    positions: [...delegations, ...unbondings],
    redelegations,
    ...(resources.actionFeeReserve !== undefined
      ? { actionFeeReserve: toAmount(resources.actionFeeReserve) }
      : {}),
  });
}

function hasStakingPositions(
  account: Account,
): account is Account & { stakingPositions: LegacyStakePosition[] } {
  return "stakingPositions" in account && Array.isArray(account.stakingPositions);
}

const normalizeLegacyPositionState = (stake: LegacyStakePosition): StakingPositionState =>
  stake.state === "inactive" && stake.uid.startsWith("finalizable-") ? "withdrawable" : stake.state;

/** The `staking` kind of a synced account, mapped from `stakingPositions` or `stakingResources`. */
export function toAccountStaking(account: Account): AccountStaking {
  const currencyId = account.currency.id;

  if (hasStakingPositions(account)) {
    return AccountStakingSchema.parse({
      positions: account.stakingPositions.map(stake => ({
        id: stake.uid,
        assetId: currencyId,
        ...(stake.delegate ? { validatorAddress: stake.delegate } : {}),
        state: normalizeLegacyPositionState(stake),
        actions: stake.actions,
        amount: toAmount(stake.amount),
        ...(stake.amountRewarded !== undefined
          ? { pendingRewards: toAmount(stake.amountRewarded) }
          : {}),
      })),
      redelegations: [],
    });
  }

  if (isStakingAccount(account) && account.stakingResources) {
    return fromStakingResources(currencyId, account.stakingResources);
  }

  throw new AccountDataNotServedError(`No staking data on the ${currencyId} account`);
}
