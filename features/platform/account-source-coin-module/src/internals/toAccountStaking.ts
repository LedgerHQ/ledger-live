import type { Stake } from "@ledgerhq/coin-module-framework/api/types";
import { AccountStakingSchema, type AccountStaking } from "@domain/entity-account-staking";

const toAmount = (value: bigint): string => (value > 0n ? value : 0n).toString();

const optionalAmount = (value: unknown): string | undefined => {
  if (typeof value === "bigint") return toAmount(value);
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.trunc(value).toString();
  }
  if (typeof value === "string" && /^\d+$/.test(value)) return value;
  return undefined;
};

const optionalString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

const optionalIsoDate = (value: unknown): string | undefined => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return undefined;
};

/** Maps `CoinModuleApi.getStakes()` rows into the `staking` account-data entity. */
export function toAccountStaking(currencyId: string, stakes: readonly Stake[]): AccountStaking {
  const positions = stakes.map(stake => {
    const details = stake.details ?? {};
    const validatorId = optionalString(details.validatorId);
    const validatorName = optionalString(details.validatorName);
    const isUnbondingState = stake.state === "deactivating" || stake.state === "withdrawable";
    const completionDate =
      optionalIsoDate(details.completionDate) ??
      optionalIsoDate(details.availableAt) ??
      (isUnbondingState ? optionalIsoDate(stake.stateUpdatedAt) : undefined);
    const activeAmount = optionalAmount(details.activeAmount);
    const inactiveAmount = optionalAmount(details.inactiveAmount);
    const withdrawableAmount = optionalAmount(details.withdrawableAmount);
    const lockedReserve = optionalAmount(details.lockedReserve);

    return {
      id: stake.uid,
      assetId: currencyId,
      ...(stake.delegate ? { validatorAddress: stake.delegate } : {}),
      ...(validatorId ? { validatorId } : {}),
      ...(validatorName ? { validatorName } : {}),
      state: stake.state,
      actions: stake.actions,
      amount: toAmount(stake.amount),
      ...(stake.amountRewarded !== undefined
        ? { pendingRewards: toAmount(stake.amountRewarded) }
        : {}),
      ...(completionDate ? { completionDate } : {}),
      ...(activeAmount !== undefined ? { activeAmount } : {}),
      ...(inactiveAmount !== undefined ? { inactiveAmount } : {}),
      ...(withdrawableAmount !== undefined ? { withdrawableAmount } : {}),
      ...(lockedReserve !== undefined ? { lockedReserve } : {}),
    };
  });

  return AccountStakingSchema.parse({
    positions,
    redelegations: [],
  });
}
