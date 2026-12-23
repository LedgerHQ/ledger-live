/**
 *  Code reference taken from src/families/ethereum/postSyncPatch.ts
 */

import type { AccountLike, Operation } from "@ledgerhq/types-live";
import { TTL_GAP } from "./constants";
import { CardanoAccount } from "./types";

const SLOT_DURATION_MS = 1000;
const INDEXING_MARGIN_MS = 10 * 60 * 1000;
const PENDING_LIFETIME_MS = TTL_GAP * SLOT_DURATION_MS + INDEXING_MARGIN_MS;

const canStillConfirm = ({ date }: Operation): boolean =>
  Date.now() - date.getTime() < PENDING_LIFETIME_MS;

// we need to preserve ADA pendingOperations because there is no mempool to do this
// we assume we need to preserve until:
// - that txid appears in operations, or the transaction expires
const postSyncPatchGen = <T extends AccountLike>(
  initial: T,
  synced: T,
  parentPendingOperation?: Operation[],
): T => {
  const pendingOperations = initial.pendingOperations || [];
  if (pendingOperations.length === 0) return synced;
  const { operations } = synced;
  synced.pendingOperations = pendingOperations.filter(
    op =>
      canStillConfirm(op) &&
      (!parentPendingOperation || // a child pending parent need to disappear if parent ada op disappear
        parentPendingOperation.some(o => o.hash === op.hash)) &&
      !operations.some(o => o.hash === op.hash), // after retain logic, we need operation to appear
  );
  return synced;
};

export const postSyncPatch = (initial: CardanoAccount, synced: CardanoAccount): CardanoAccount => {
  const acc = postSyncPatchGen(initial, synced);
  const { subAccounts, pendingOperations } = acc;
  const initialSubAccounts = initial.subAccounts;

  if (subAccounts && initialSubAccounts) {
    acc.subAccounts = subAccounts.map(subAccount => {
      const initialSubAccount = initialSubAccounts.find(a => a.id === subAccount.id);
      if (!initialSubAccount) return subAccount;
      return postSyncPatchGen(initialSubAccount, subAccount, pendingOperations);
    });
  }

  return acc;
};
