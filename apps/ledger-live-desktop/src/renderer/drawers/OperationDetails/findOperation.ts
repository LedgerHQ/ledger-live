import { findOperationByHash } from "@features/platform-wallet-api-operation-details";
import { findOperationInAccount } from "@ledgerhq/live-common/operation";
import type { AccountLike, Operation, OperationId } from "@ledgerhq/types-live";

export function findOperationByIdOrHash(
  account: AccountLike,
  operationId: OperationId,
): Operation | null {
  const operationWithSameId = findOperationInAccount(account, operationId);
  if (operationWithSameId) return operationWithSameId;

  const hash = operationId.split("-").at(-2);
  if (!hash) return null;

  return findOperationByHash(account, hash) ?? null;
}
