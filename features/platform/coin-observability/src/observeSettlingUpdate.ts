import type { LooseAnyAccountId } from "@domain/entity-account";
import { readCoinObservabilityConfig } from "./config";
import {
  settledPendingOperations,
  type SettledPendingOperation,
  type SettlementAccount,
  type SettlementMainAccount,
  type SettlementOperation,
} from "./settledPendingOperations";

type AccountUpdater<A> = (account: A) => A;

export type SettlementObserver<A, L, Op> = {
  onSettled(settled: SettledPendingOperation<L, Op>, mainAccount: A): void;
  onError(error: unknown): void;
};

/** Reports once the store holds the update, never from inside the reducer. */
export function observeSettlingUpdate<
  Op extends SettlementOperation,
  L extends SettlementAccount<Op>,
  A extends SettlementMainAccount<L>,
>(
  accountId: LooseAnyAccountId,
  updater: AccountUpdater<A>,
  apply: (accountId: LooseAnyAccountId, updater: AccountUpdater<A>) => void,
  observer: SettlementObserver<A, L, Op>,
): void {
  if (!readCoinObservabilityConfig()) {
    apply(accountId, updater);
    return;
  }

  let before: A | undefined;
  let after: A | undefined;
  apply(accountId, account => {
    before = account;
    after = updater(account);
    return after;
  });
  if (!before || !after || before === after) return;

  let settledOperations: SettledPendingOperation<L, Op>[];
  try {
    settledOperations = settledPendingOperations<Op, L>(before, after);
  } catch (error) {
    observer.onError(error);
    return;
  }
  for (const settled of settledOperations) {
    try {
      observer.onSettled(settled, after);
    } catch (error) {
      observer.onError(error);
    }
  }
}
