import type { Account, AccountLike, Operation, AnyAccountId } from "@ledgerhq/types-live";
import { log } from "@ledgerhq/logs";
import {
  observeSettlingUpdate,
  type SettlementObserver,
} from "@features/platform-coin-observability";
import {
  buildTransactionSettlementEvent,
  emitTransactionEvent,
} from "@ledgerhq/transaction-observability";

type AccountUpdater = (account: Account) => Account;

const settlementEvents: SettlementObserver<Account, AccountLike, Operation> = {
  onSettled: ({ account, operation, outcome }, mainAccount) =>
    emitTransactionEvent(
      buildTransactionSettlementEvent({ account, mainAccount, operation, outcome }),
    ),
  onError: error =>
    log("tx-observability", "Failed to emit settlement event", {
      errorName: error instanceof Error ? error.name : "Unknown",
    }),
};

export function applyAndObserveSettlements(
  accountId: AnyAccountId,
  updater: AccountUpdater,
  apply: (accountId: AnyAccountId, updater: AccountUpdater) => void,
): void {
  observeSettlingUpdate(accountId, updater, apply, settlementEvents);
}
