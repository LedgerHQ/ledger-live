import type { AccountBalanceToolAccount } from "@devtools/account-bricks";

export type { AccountBalanceToolAccount, AccountBalanceToolRow } from "@devtools/account-bricks";

export interface AccountBalanceToolProps {
  readonly accounts: readonly AccountBalanceToolAccount[];
  /** Reads the account's balance again, whatever its age. */
  readonly onRead: (accountUUID: string) => void;
  readonly onReadAll: () => void;
}
