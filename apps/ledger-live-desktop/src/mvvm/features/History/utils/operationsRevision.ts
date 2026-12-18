import type { Account, AccountLike, Operation } from "@ledgerhq/types-live";

function nestedCount({ internalOperations, nftOperations, subOperations }: Operation): number {
  return (
    (internalOperations?.length ?? 0) + (nftOperations?.length ?? 0) + (subOperations?.length ?? 0)
  );
}

function accountRevision(account: AccountLike): string {
  const nested = account.operations.reduce((sum, operation) => sum + nestedCount(operation), 0);
  const pending = account.pendingOperations
    .map(operation => `${operation.id}+${nestedCount(operation)}`)
    .join(",");
  return `${account.operations.length}:${account.operations[0]?.id ?? ""}:${nested}:${pending}`;
}

export function operationsRevision(account: Account): string {
  const subAccounts = account.subAccounts ?? [];
  return [accountRevision(account), ...subAccounts.map(accountRevision)].join("|");
}
