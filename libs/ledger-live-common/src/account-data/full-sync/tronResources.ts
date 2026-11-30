import BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/types-live";
import { AccountDataNotServedError } from "@domain/api-account-data";
import { TronAccountResourcesSchema, type TronAccountResources } from "@domain/entity-account-tron";
import { toAmount } from "./balance";

type FrozenPair = {
  bandwidth?: { amount: BigNumber };
  energy?: { amount: BigNumber };
};

type LegacyTronResources = {
  energy?: BigNumber;
  bandwidth?: {
    freeUsed: BigNumber;
    freeLimit: BigNumber;
    gainedUsed: BigNumber;
    gainedLimit: BigNumber;
  };
  frozen?: FrozenPair;
  legacyFrozen?: FrozenPair;
  delegatedFrozen?: FrozenPair;
  unFrozen?: {
    bandwidth?: { amount: BigNumber }[];
    energy?: { amount: BigNumber }[];
  };
};

const hasTronResources = (
  account: Account,
): account is Account & { tronResources: LegacyTronResources } =>
  account.currency.family === "tron" &&
  "tronResources" in account &&
  account.tronResources !== undefined &&
  account.tronResources !== null;

const sumUnfrozen = (entries?: { amount: BigNumber }[]): BigNumber =>
  (entries ?? []).reduce((total, entry) => total.plus(entry.amount), new BigNumber(0));

/** The family-specific `tronResources` kind of a synced Tron account. */
export function toTronAccountResources(account: Account): TronAccountResources {
  if (!hasTronResources(account)) {
    throw new AccountDataNotServedError(`No tronResources on ${account.currency.id} account`);
  }

  const { tronResources } = account;
  const energy = tronResources.energy ?? new BigNumber(0);
  const bw = tronResources.bandwidth;
  const freeBandwidth = bw ? BigNumber.max(0, bw.freeLimit.minus(bw.freeUsed)) : new BigNumber(0);
  const stakedBandwidth = bw
    ? BigNumber.max(0, bw.gainedLimit.minus(bw.gainedUsed))
    : new BigNumber(0);
  const bandwidth = freeBandwidth.plus(stakedBandwidth);

  const frozenBalance = BigNumber(tronResources.frozen?.bandwidth?.amount ?? 0)
    .plus(tronResources.frozen?.energy?.amount ?? 0)
    .plus(tronResources.legacyFrozen?.bandwidth?.amount ?? 0)
    .plus(tronResources.legacyFrozen?.energy?.amount ?? 0)
    .plus(tronResources.delegatedFrozen?.bandwidth?.amount ?? 0)
    .plus(tronResources.delegatedFrozen?.energy?.amount ?? 0)
    .plus(sumUnfrozen(tronResources.unFrozen?.bandwidth))
    .plus(sumUnfrozen(tronResources.unFrozen?.energy));

  return TronAccountResourcesSchema.parse({
    energy: toAmount(energy),
    bandwidth: toAmount(bandwidth),
    frozenBalance: toAmount(frozenBalance),
  });
}
