import type { AccountReceiveNotices } from "@domain/entity-account-receive";
import type { AccountLike } from "@ledgerhq/types-live";
import { bakers } from "@ledgerhq/coin-tezos/network";
import type { TezosCoinConfig } from "@ledgerhq/coin-tezos/config";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";
import type { Delegation } from "./types";

export function getAccountDelegationSync(account: AccountLike): Delegation | null | undefined {
  const op = account.operations.find(
    op => !op.hasFailed && (op.type === "DELEGATE" || op.type === "UNDELEGATE"),
  );
  const pendingOp = account.pendingOperations
    .filter(op => !account.operations.some(o => op.hash === o.hash))
    .find(op => op.type === "DELEGATE" || op.type === "UNDELEGATE");
  const isPending = !!pendingOp;
  const operation = pendingOp && pendingOp.type === "DELEGATE" ? pendingOp : op;

  if (!operation || operation.type === "UNDELEGATE") {
    return null;
  }

  const recentOps = account.operations
    .filter(op => op.date > operation.date)
    .concat(account.pendingOperations);
  const sendShouldWarnDelegation = !recentOps.some(op => op.type === "OUT");
  const receiveShouldWarnDelegation = !recentOps.some(op => op.type === "IN");
  return {
    isPending,
    operation,
    address: operation.recipients[0],
    baker: null,
    sendShouldWarnDelegation,
    receiveShouldWarnDelegation,
  };
}

export function toAccountReceiveNotices(account: AccountLike): AccountReceiveNotices {
  return getAccountDelegationSync(account)?.receiveShouldWarnDelegation
    ? { delegatedFunds: true }
    : {};
}

export function isAccountDelegating(account: AccountLike): boolean {
  return !!getAccountDelegationSync(account);
}

export async function loadAccountDelegation(
  account: AccountLike,
): Promise<Delegation | null | undefined> {
  const delegation = getAccountDelegationSync(account);
  if (!delegation) return null;
  const baker = await bakers.loadBaker(buildContext<TezosCoinConfig>("tezos"), delegation.address);
  return { ...delegation, baker };
}
