import type {
  LooseAccountId,
  LooseAnyAccountId,
  LooseWalletApiAccountId,
} from "@domain/entity-account";
import { OperationDetailsAccountNotFound, OperationDetailsOperationNotFound } from "./errors";
import type { OperationDetailsRequest } from "./server";

export type OperationDetailsOperation = { hash: string; type: string };

/** The fields the lookup reads, so that the apps can pass their accounts as they are. */
export type OperationDetailsAccount<Operation extends OperationDetailsOperation> = {
  id: LooseAnyAccountId;
  parentId?: LooseAccountId;
  operations: readonly Operation[];
  pendingOperations: readonly Operation[];
};

export type OperationDetailsTarget<Operation extends OperationDetailsOperation> = {
  accountId: LooseAnyAccountId;
  parentId: LooseAccountId | undefined;
  operation: Operation;
};

const INCOMING_TYPES = new Set(["IN", "NFT_IN", "REWARD", "REWARD_PAYOUT"]);

/**
 * The operation the user made comes first (OUT, DELEGATE, STAKE, WITHDRAW...), then what the
 * transaction brought in, then a fees-only operation, which shows no amount.
 */
function priority({ type }: OperationDetailsOperation): number {
  if (type === "FEES") return 2;
  if (INCOMING_TYPES.has(type)) return 1;
  return 0;
}

function findBestByHash<Operation extends OperationDetailsOperation>(
  operations: readonly Operation[],
  hash: string,
): Operation | undefined {
  let best: Operation | undefined;
  for (const operation of operations) {
    if (operation.hash !== hash) continue;
    if (!best || priority(operation) < priority(best)) best = operation;
  }
  return best;
}

/**
 * The account's operation with the hash, confirmed before pending. When several operations share
 * the hash (self-transfer, delegation with a reward), the user's own action comes first, a
 * fees-only operation last, then array order.
 */
export function findOperationByHash<Operation extends OperationDetailsOperation>(
  account: Pick<OperationDetailsAccount<Operation>, "operations" | "pendingOperations">,
  hash: string,
): Operation | undefined {
  return (
    findBestByHash(account.operations, hash) ?? findBestByHash(account.pendingOperations, hash)
  );
}

export function findOperationDetailsTarget<Operation extends OperationDetailsOperation>(
  { walletAccountId, transactionHash }: OperationDetailsRequest,
  {
    accounts,
    getAccountIdFromWalletAccountId,
  }: {
    accounts: readonly OperationDetailsAccount<Operation>[];
    getAccountIdFromWalletAccountId: (
      walletAccountId: LooseWalletApiAccountId,
    ) => LooseAnyAccountId | undefined;
  },
): OperationDetailsTarget<Operation> {
  const accountId = getAccountIdFromWalletAccountId(walletAccountId);
  const account = accounts.find(candidate => candidate.id === accountId);
  if (!account) throw new OperationDetailsAccountNotFound(`No account for ${walletAccountId}`);

  const operation = findOperationByHash(account, transactionHash);
  if (!operation) throw new OperationDetailsOperationNotFound(`No operation ${transactionHash}`);

  return { accountId: account.id, parentId: account.parentId, operation };
}
