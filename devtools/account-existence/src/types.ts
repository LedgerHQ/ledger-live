import type { AccountExistenceToolAccount } from "@devtools/account-bricks";

export type { AccountExistenceToolAccount } from "@devtools/account-bricks";

export interface AccountExistenceToolProps {
  readonly accounts: readonly AccountExistenceToolAccount[];
  /** Reads the account existence again, whatever its age. */
  readonly onRead: (accountUUID: string) => void;
  readonly onReadAll: () => void;
}
