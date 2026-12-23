import type { Transaction } from "@ledgerhq/live-common/families/cardano/types";

export type PredefinedVoteTarget = Exclude<
  NonNullable<Transaction["voteTarget"]>,
  { type: "drep" }
>;
