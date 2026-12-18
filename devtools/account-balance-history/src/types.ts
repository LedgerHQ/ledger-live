import type { AccountBalanceHistoryToolAccount } from "@devtools/account-bricks";

export type {
  AccountBalanceHistoryToolAccount,
  AccountBalanceHistoryToolSeries,
} from "@devtools/account-bricks";

export interface AccountBalanceHistoryToolProps {
  readonly ranges: readonly string[];
  readonly range: string;
  readonly onRangeChange: (range: string) => void;
  readonly accounts: readonly AccountBalanceHistoryToolAccount[];
  /** Reads the account's history for the selected range again, whatever its age. */
  readonly onRead: (accountUUID: string) => void;
  readonly onReadAll: () => void;
  /** The app's countervalue setting, e.g. `USD`: the only fiat its rates are loaded for. */
  readonly fiat: string;
  /** Reads and shows the history valued in `fiat`. */
  readonly countervalue: boolean;
  readonly onCountervalueChange: (countervalue: boolean) => void;
}
