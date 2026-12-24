import type { Account, AccountLike, Operation } from "@ledgerhq/types-live";
import { shouldRetainPendingOperation } from "@ledgerhq/ledger-wallet-framework/account/pending";
import BigNumber from "bignumber.js";
import { isUtxoAccount } from "./account-module/host";
import { moduleOperationRefOf, spentOutpointsOf } from "./account-module/legacyHistory";

const inputsOf = (op: Operation) =>
  spentOutpointsOf(op.extra as { inputs?: unknown } | undefined) ?? [];

/**
 * After each sync or scan, remove operations from the pending pools if necessary
 * Operations stay pending if and only if
 *  - they are not confirmed, i.e. their hash does not appear in the operation list
 *  - they are not outdated, i.e. their sequence number is at least greater than the
 *    sequence number of the latest transaction. A send of a UTXO account has no sequence number:
 *    it is outdated once a confirmed operation spends one of its inputs
 *  - they are still within the optimistic retention window
 * NOTE Compared to the default behaviour
 *  - pending operations of token accounts are cleaned up, so we don't see both pending and completed
 *    sub operations in the operation details drawer
 *  - pending operations are cleaned if their hash already belong to the completed operations, preventing
 *    undesired replacement (ex: optimistic operation for self token sending on EVM is incomplete, since
 *    it only contains the OUT sub operation)
 */
export function postSync(initial: Account, synced: Account): Account {
  // an operation without a sequence number must not collapse the baseline back to -1
  const lastOperation = synced.operations.find(
    op => ["OUT", "FEES"].includes(op.type) && op.transactionSequenceNumber !== undefined,
  );
  const latestSequence = lastOperation?.transactionSequenceNumber ?? new BigNumber(-1);

  function isOutdated(account: AccountLike, op: Operation): boolean {
    if (op.transactionSequenceNumber !== undefined) {
      return !op.transactionSequenceNumber.gt(latestSequence);
    }
    const inputs = new Set(inputsOf(op));
    const isLegacyUtxoSend = inputs.size > 0 && isUtxoAccount(synced.currency, synced.xpub);
    if (!moduleOperationRefOf(op) && !isLegacyUtxoSend) return true;
    return account.operations.some(o => inputsOf(o).some(input => inputs.has(input)));
  }

  function isPending(account: AccountLike, op: Operation): boolean {
    return (
      // Operation is not confirmed
      !account.operations.some(o => o.hash === op.hash) &&
      // Operation is not outdated
      !isOutdated(account, op) &&
      // Operation is still optimistic. Checked against the parent, which owns the nonce space.
      shouldRetainPendingOperation(synced, op)
    );
  }

  const pendingOperations = initial.pendingOperations.length
    ? initial.pendingOperations.filter(op => isPending(synced, op))
    : [];
  const subAccounts = synced.subAccounts?.length
    ? synced.subAccounts.map(subAccount => ({
        ...subAccount,
        pendingOperations: subAccount.pendingOperations.filter(op => isPending(subAccount, op)),
      }))
    : [];

  return { ...synced, pendingOperations, subAccounts };
}
