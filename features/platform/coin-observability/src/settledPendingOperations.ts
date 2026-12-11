/** A legacy `Operation` satisfies it. */
export type SettlementOperation = {
  hash: string;
  hasFailed?: boolean;
  blockHeight?: number | null;
};

/** A legacy `Account` or `TokenAccount` satisfies it. */
export type SettlementAccount<Op extends SettlementOperation = SettlementOperation> = {
  id: string;
  operations: readonly Op[];
  pendingOperations: readonly Op[];
};

/** A legacy `Account` satisfies it, with `L` as `AccountLike`. */
export type SettlementMainAccount<L> = L & { subAccounts?: readonly L[] };

export type PendingOperationOutcome = "settled_success" | "settled_failed" | "expired_unconfirmed";

export type SettledPendingOperation<L, Op> = {
  account: L;
  operation: Op;
  outcome: PendingOperationOutcome;
};

const subAccountsFirst = <L>(account: SettlementMainAccount<L>): L[] => [
  ...(account.subAccounts ?? []),
  account,
];

function outcomeOf(confirmed: SettlementOperation[]): PendingOperationOutcome {
  if (confirmed.length === 0) return "expired_unconfirmed";
  return confirmed.some(operation => operation.hasFailed) ? "settled_failed" : "settled_success";
}

/** Reads outcomes across every account: a reverted ERC-20 transfer leaves no token-account operation. */
export function settledPendingOperations<
  Op extends SettlementOperation,
  L extends SettlementAccount<Op>,
>(
  before: SettlementMainAccount<L>,
  after: SettlementMainAccount<L>,
): SettledPendingOperation<L, Op>[] {
  const afterAccounts = subAccountsFirst(after);
  const afterIds = new Set(afterAccounts.map(account => account.id));
  const stillPending = new Set(
    afterAccounts.flatMap(account => account.pendingOperations.map(operation => operation.hash)),
  );
  // History may hold mempool rows (Bitcoin, Zcash): only a mined row settles the operation.
  const confirmedOperations = (hash: string) =>
    afterAccounts.flatMap(account =>
      account.operations.filter(o => o.hash === hash && Boolean(o.blockHeight)),
    );

  const reported = new Set<string>();
  const settled: SettledPendingOperation<L, Op>[] = [];
  for (const account of subAccountsFirst(before)) {
    if (!afterIds.has(account.id)) continue;
    for (const operation of account.pendingOperations) {
      if (stillPending.has(operation.hash) || reported.has(operation.hash)) continue;
      reported.add(operation.hash);
      settled.push({
        account,
        operation,
        outcome: outcomeOf(confirmedOperations(operation.hash)),
      });
    }
  }
  return settled;
}
