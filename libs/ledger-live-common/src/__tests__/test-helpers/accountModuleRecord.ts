import { toJsonBalance, type AccountOperation } from "@ledgerhq/account-module-framework";
import { BASE_ACCOUNT_STATE_VERSION, emptyState } from "@ledgerhq/account-module-base";
import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import type { Account, Operation } from "@ledgerhq/types-live";
import { getPendingNativeSpent } from "../../bridge/generic-coin-framework/utils";
import { moduleOperationRef } from "../../bridge/generic-coin-framework/account-module/legacyHistory";

export function nativeBalanceOf(account: Account): Balance {
  const value = BigInt(account.balance.toFixed());
  const spendable = BigInt(account.spendableBalance.toFixed());
  const locked = value > spendable ? value - spendable : 0n;
  return { value, asset: { type: "native" }, ...(locked > 0n ? { locked } : {}) };
}

/** A pending operation as the account module records the transaction it broadcast. */
function asBroadcast(account: Account, operation: Operation, date: Date): AccountOperation {
  return {
    id: `${operation.hash}-${operation.type}`,
    hash: operation.hash,
    type: operation.type,
    value: BigInt(getPendingNativeSpent([operation]).toFixed()),
    fee: BigInt(operation.fee.toFixed()),
    asset: { type: "native" },
    senders: [account.freshAddress],
    recipients: operation.recipients,
    block: null,
    date,
    failed: false,
    optimistic: true,
  };
}

/** The account as the account module path stores it: its state, and pending rows that name the module's operations. */
export function withAccountModuleBalances<A extends Account>(account: A, balances?: Balance[]): A {
  if (!balances && !(account.balance.isFinite() && account.spendableBalance.isFinite())) {
    return account;
  }
  const now = Date.now();
  const state = {
    ...emptyState(),
    balances: (balances ?? [nativeBalanceOf(account)]).map(toJsonBalance),
    refreshedAt: { balances: now, stakes: now, operations: now },
  };
  const pendingOperations = (account.pendingOperations ?? []).map(operation => ({
    ...operation,
    extra: {
      ...(operation.extra as Record<string, unknown>),
      accountModule: moduleOperationRef(
        asBroadcast(account, operation, new Date(now)),
        account.freshAddress,
        operation.type,
      ),
    },
  }));
  return {
    ...account,
    pendingOperations,
    accountModule: { state: { version: BASE_ACCOUNT_STATE_VERSION, data: state } },
  };
}
