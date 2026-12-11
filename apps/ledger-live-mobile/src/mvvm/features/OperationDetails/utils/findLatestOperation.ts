import { findOperationByHash } from "@features/platform-wallet-api-operation-details";
import { findOperationInAccount } from "@ledgerhq/live-common/operation";
import type { AccountLike, Operation } from "@ledgerhq/types-live";

/**
 * The operation as the account holds it now. A sync can confirm a pending operation under another
 * id (an EVM `-OUT` becomes `-FEES`), so a pending operation of the account is found again by hash.
 */
export function findLatestOperation(account: AccountLike, operation: Operation): Operation {
  const withSameId = findOperationInAccount(account, operation.id);
  if (withSameId) return withSameId;

  const isPendingOfAccount = operation.blockHeight === null && operation.accountId === account.id;
  return (isPendingOfAccount && findOperationByHash(account, operation.hash)) || operation;
}
