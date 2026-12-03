type Balance = Readonly<{ isZero: () => boolean }>;

type ActivitySource = Readonly<{
  operations: readonly unknown[];
  pendingOperations: readonly unknown[];
  operationsCount?: number;
  balance?: Balance;
}>;

function hasRecordedActivity({
  operations,
  pendingOperations,
  operationsCount = 0,
  balance,
}: ActivitySource): boolean {
  const hasOperations = operations.length > 0 || pendingOperations.length > 0;
  const hasOperationTotal = operationsCount > 0;
  const hasBalance = balance != null && !balance.isZero();
  return hasOperations || hasOperationTotal || hasBalance;
}

export function hasAccountActivity(
  account: ActivitySource & Readonly<{ subAccounts?: readonly ActivitySource[] }>,
): boolean {
  return [account, ...(account.subAccounts ?? [])].some(hasRecordedActivity);
}

type BalanceRow = Readonly<{ balance: string }>;

type AccountDataActivity = Readonly<{
  used: boolean | undefined;
  balances: readonly BalanceRow[] | undefined;
  operations: readonly unknown[] | undefined;
  operationsTotal: number | undefined;
}>;

export function hasAccountDataActivity({
  used,
  balances,
  operations,
  operationsTotal,
}: AccountDataActivity): boolean | undefined {
  if (used === undefined || balances === undefined) return undefined;
  const holdsFunds = balances.some(({ balance }) => balance !== "0");
  const hasOperations = (operations?.length ?? 0) > 0 || (operationsTotal ?? 0) > 0;
  return used || holdsFunds || hasOperations;
}
