import type {
  AccountOperationToolAccount,
  AccountOperationToolQuery,
} from "@devtools/account-bricks";

export type {
  AccountOperationToolAccount,
  AccountOperationToolQuery,
  AccountOperationToolRow,
  AccountOperationToolWindow,
} from "@devtools/account-bricks";

export interface AccountOperationToolProps {
  readonly accounts: readonly AccountOperationToolAccount[];
  /** Reads the head of the account's `queryKey` window again, whatever its age. */
  readonly onRead: (accountUUID: string, queryKey: string) => void;
  readonly onReadMore: (accountUUID: string, queryKey: string) => void;
  /** Reads every account with these options, into their window. */
  readonly onReadAll: (query: AccountOperationToolQuery) => void;
  /** Reads one account with these options, into their window. */
  readonly onReadAccount: (accountUUID: string, query: AccountOperationToolQuery) => void;
  /** The asset ids the accounts hold, suggested for the filter. */
  readonly assetIds: readonly string[];
  /** The app's countervalue setting, e.g. `USD`: the only fiat its rates are loaded for. */
  readonly fiat: string;
}
