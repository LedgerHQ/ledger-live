export type TronStakingIntent = "stake" | "vote" | "claim";

export type TronBalanceSummary = Readonly<{
  available: string;
  frozen: string;
  bandwidth: string;
  energy: string;
}>;

export type TronVote = Readonly<{
  address: string;
  name: string | null;
  voteCount: number;
  isSR: boolean;
  explorerUrl?: string;
}>;

export type TronVotes = Readonly<{
  tronPower: number;
  votes: readonly TronVote[];
  totalVotesUsed: number;
  /** In TRX, formatted in the user's unit. */
  unwithdrawnReward: string;
  hasRewards: boolean;
  /** Whole days since the last vote; 0 when the account never voted. */
  durationDays: number;
  /** When rewards can be claimed again; absent once the claim cooldown is over. */
  nextRewardDate?: Date;
}>;
