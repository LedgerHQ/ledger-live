import BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/types-live";
import { AccountDataNotServedError } from "@domain/api-account-data";
import {
  AccountTronResourcesSchema,
  type AccountTronResources,
} from "@domain/entity-account-family-tron";
import { isTronAccount, type TronAccount } from "../../families/tron/types";

const toUnits = (value: BigNumber): string =>
  value.isFinite() && value.gt(0) ? value.integerValue(BigNumber.ROUND_DOWN).toFixed() : "0";

const toIsoDate = (date: Date | null | undefined): string | undefined =>
  date instanceof Date && !Number.isNaN(date.getTime()) ? date.toISOString() : undefined;

const latestVoteDate = (account: TronAccount): Date | undefined => {
  const voteTimes = account.operations
    .filter(operation => operation.type === "VOTE")
    .map(operation => operation.date.getTime());
  return voteTimes.length > 0 ? new Date(Math.max(...voteTimes)) : undefined;
};

/** The `tron:resources` kind of a synced account: its available energy and bandwidth, Tron power, votes and pending reward. */
export function toAccountTronResources(account: Account): AccountTronResources {
  if (!isTronAccount(account)) {
    throw new AccountDataNotServedError(`No Tron resources on the ${account.currency.id} account`);
  }
  const {
    energy,
    bandwidth,
    tronPower,
    votes,
    unwithdrawnReward,
    lastVotedDate,
    lastWithdrawnRewardDate,
  } = account.tronResources;
  const availableBandwidth = bandwidth.freeLimit
    .plus(bandwidth.gainedLimit)
    .minus(bandwidth.gainedUsed)
    .minus(bandwidth.freeUsed);
  return AccountTronResourcesSchema.parse({
    energy: toUnits(energy),
    bandwidth: toUnits(availableBandwidth),
    tronPower: Math.max(0, Math.trunc(tronPower)),
    votes: votes.map(({ address, voteCount, name }) => ({
      address,
      voteCount,
      name: name || undefined,
    })),
    unwithdrawnReward: toUnits(unwithdrawnReward),
    lastVotedDate: toIsoDate(lastVotedDate) ?? toIsoDate(latestVoteDate(account)),
    lastWithdrawnRewardDate: toIsoDate(lastWithdrawnRewardDate),
  });
}
