import type { AccountLike, OperationId } from "@ledgerhq/types-live";

/** Some hashes contain hyphens: pass the account holding the swap to get those in full. */
export function getHashFromOperationId(
  operationId: OperationId,
  holder?: AccountLike,
): string | undefined {
  const accountId = getAccountIds(holder).find(id => operationId.startsWith(`${id}-`));
  if (!accountId) return /-([^-:]+)-[A-Z_]+(?:-i\d+)?$/.exec(operationId)?.[1];

  const hashAndType = operationId.slice(accountId.length + 1);
  return /^([^:]+)-[A-Z_]+(?:-i\d+)?$/.exec(hashAndType)?.[1];
}

function getAccountIds(holder: AccountLike | undefined): string[] {
  if (!holder) return [];
  return holder.type === "TokenAccount" ? [holder.id, holder.parentId] : [holder.id];
}
