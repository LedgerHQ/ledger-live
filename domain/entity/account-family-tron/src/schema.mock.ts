import { AccountTronResourcesSchema, type AccountTronResources } from "./schema";

type AccountTronResourcesInput = {
  energy: string;
  bandwidth: string;
  tronPower: number;
  votes: { address: string; voteCount: number; name?: string }[];
  unwithdrawnReward: string;
  lastVotedDate: string;
  lastWithdrawnRewardDate: string;
};

export function mockAccountTronResources(
  overrides?: Partial<AccountTronResourcesInput>,
): AccountTronResources {
  return AccountTronResourcesSchema.parse({
    energy: "1200",
    bandwidth: "600",
    tronPower: 3,
    votes: [{ address: "TSrAddress1", voteCount: 3 }],
    unwithdrawnReward: "1500000",
    ...overrides,
  });
}
