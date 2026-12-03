import type { AccountUUID } from "@domain/entity-account";
import { hasAccountDataActivity } from "@features/flow-account-detail-hero";
import { useAccountBalances, useAccountOperations, useAccountUsed } from "./useAccountReads";

export function useAccountHasActivity(accountUUID: AccountUUID | undefined): boolean | undefined {
  const used = useAccountUsed(accountUUID);
  const { rows } = useAccountBalances(accountUUID);
  const { operations, total } = useAccountOperations(accountUUID);
  return hasAccountDataActivity({ used, balances: rows, operations, operationsTotal: total });
}
