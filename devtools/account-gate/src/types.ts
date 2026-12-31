import type { AccountGateToolAccount } from "@devtools/account-bricks";

export type {
  AccountGateToolAccount,
  AccountGateToolAsset,
  AccountGateToolRead,
} from "@devtools/account-bricks";

export interface AccountGateToolProps {
  readonly accounts: readonly AccountGateToolAccount[];
  /** Reads the account gate again, whatever its age. */
  readonly onRead: (accountUUID: string) => void;
  readonly onReadAll: () => void;
  /** Reads the gate of one asset of the account, a token id or the native coin id. */
  readonly onReadAsset: (accountUUID: string, assetId: string) => void;
}
