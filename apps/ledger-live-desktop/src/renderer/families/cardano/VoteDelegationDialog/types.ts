import type { Transaction } from "@ledgerhq/live-common/families/cardano/types";

export type VoteTarget = NonNullable<Transaction["voteTarget"]>;
