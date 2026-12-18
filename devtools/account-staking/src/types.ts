import type { AccountStakingToolAccount } from "@devtools/account-bricks";

export type {
  AccountStakingToolAccount,
  AccountStakingToolPosition,
  AccountStakingToolRedelegation,
  AccountStakingToolSummary,
} from "@devtools/account-bricks";

export interface AccountStakingToolProps {
  readonly accounts: readonly AccountStakingToolAccount[];
  readonly onRead: (accountUUID: string) => void;
  readonly onReadAll: () => void;
}
