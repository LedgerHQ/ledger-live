import type { AccountBalanceToolProps } from "@devtools/account-balance";
import type { AccountBalanceHistoryToolProps } from "@devtools/account-balance-history";
import type { AccountExistenceToolProps } from "@devtools/account-existence";
import type { AccountGateToolProps } from "@devtools/account-gate";
import type { AccountOperationToolProps } from "@devtools/account-operation";
import type { AccountReceiveToolProps } from "@devtools/account-receive";
import type { AccountStakingToolProps } from "@devtools/account-staking";

export interface AccountToolAccount {
  readonly accountUUID: string;
  /** The serialized account descriptor, e.g. `account:2:utxo:litecoin:…`. */
  readonly descriptor: string;
  /** Absent for an account with no name in the names slice. */
  readonly name?: string;
}

/** The props of each account tool, whose data this tool shows for the one account selected. */
export interface AccountToolProps {
  readonly accounts: readonly AccountToolAccount[];
  readonly balance: AccountBalanceToolProps;
  readonly staking: AccountStakingToolProps;
  readonly operation: AccountOperationToolProps;
  readonly balanceHistory: AccountBalanceHistoryToolProps;
  readonly receive: AccountReceiveToolProps;
  readonly existence: AccountExistenceToolProps;
  readonly gate: AccountGateToolProps;
}
