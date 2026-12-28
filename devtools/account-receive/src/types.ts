import type { AccountReceiveToolAccount } from "@devtools/account-bricks";

export type {
  AccountReceiveToolAccount,
  AccountReceiveToolAddress,
} from "@devtools/account-bricks";

export interface AccountReceiveToolProps {
  readonly accounts: readonly AccountReceiveToolAccount[];
  /** Reads the account's receive again, whatever its age. */
  readonly onRead: (accountUUID: string) => void;
  readonly onReadAll: () => void;
}
