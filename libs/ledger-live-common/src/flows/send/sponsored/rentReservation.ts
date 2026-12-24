import BigNumber from "bignumber.js";
import type { Account, AnyAccountId, Operation, OperationId } from "@ledgerhq/types-live";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";

/** Pending OUT op locking the TX-A rent, and the network fee it burns, on the account that pays it
 * until sync: the provider broadcasts TX-A, so nothing else records it locally. */
export function buildRentReservationOperation({
  accountId,
  payerAddress,
  paymentTxId,
  rentAmount,
  networkFee,
  reservationSequence,
}: {
  /** The main account for a rent paid in the native asset, else the fee token's sub-account. */
  accountId: AnyAccountId;
  payerAddress: string;
  paymentTxId: string;
  rentAmount: bigint;
  /** In the native asset, so zero on a sub-account. */
  networkFee: bigint;
  reservationSequence: string;
}): Operation | null {
  if (!paymentTxId || !payerAddress) return null;

  const rent = new BigNumber(rentAmount.toString());
  if (rent.lte(0)) return null;

  // addPendingOperation dedups by sequence, so this must not collide with TX-C's optimistic op.
  const sequence = new BigNumber(reservationSequence);
  if (!sequence.isFinite()) return null;

  return {
    id: encodeOperationId(accountId, paymentTxId, "OUT"),
    hash: paymentTxId,
    type: "OUT",
    value: rent,
    fee: new BigNumber(networkFee.toString()),
    senders: [payerAddress],
    recipients: [],
    blockHeight: null,
    blockHash: null,
    transactionSequenceNumber: sequence,
    accountId,
    date: new Date(),
    extra: {},
  };
}

/** Drops a pending op from the account and its sub-accounts; the same account when none has it. */
export function removePendingOperation(account: Account, operationId: OperationId): Account {
  const isKept = (op: Operation) => op.id !== operationId;
  const subAccounts = account.subAccounts?.map(subAccount =>
    subAccount.pendingOperations.every(isKept)
      ? subAccount
      : { ...subAccount, pendingOperations: subAccount.pendingOperations.filter(isKept) },
  );
  const subAccountsChanged = !!subAccounts?.some(
    (subAccount, index) => subAccount !== account.subAccounts?.[index],
  );
  if (!subAccountsChanged && account.pendingOperations.every(isKept)) return account;
  return {
    ...account,
    pendingOperations: account.pendingOperations.filter(isKept),
    ...(subAccountsChanged ? { subAccounts } : {}),
  };
}
