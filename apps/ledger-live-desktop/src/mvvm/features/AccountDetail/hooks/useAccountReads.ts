import type { AccountUUID } from "@domain/entity-account";
import { selectAccountBalances } from "@domain/entity-account-balance";
import {
  selectAccountOperations,
  selectAccountOperationsTotal,
  type AccountOperationsQuery,
} from "@domain/entity-account-operation";
import { selectAccountReceive } from "@domain/entity-account-receive";
import { selectAccountStatus } from "@domain/entity-account-status";
import { useAccountData } from "@features/platform-account-data";
import { useSelector } from "LLD/hooks/redux";

export const ACCOUNT_DETAIL_OPERATIONS_QUERY: AccountOperationsQuery = { limit: 20 };

export function useAccountBalances(accountUUID: AccountUUID | undefined) {
  const { pending, error, refresh } = useAccountData("balance", accountUUID);
  const rows = useSelector(state =>
    accountUUID ? selectAccountBalances(state, accountUUID) : undefined,
  );
  return { rows, pending, error, refresh };
}

export function useAccountReceiveAddress(accountUUID: AccountUUID | undefined): string | undefined {
  useAccountData("receive", accountUUID);
  return useSelector(state =>
    accountUUID ? selectAccountReceive(state, accountUUID)?.address : undefined,
  );
}

export function useAccountUsed(accountUUID: AccountUUID | undefined): boolean | undefined {
  useAccountData("accountStatus", accountUUID);
  return useSelector(state =>
    accountUUID ? selectAccountStatus(state, accountUUID)?.used : undefined,
  );
}

export function useAccountOperations(accountUUID: AccountUUID | undefined) {
  const query = ACCOUNT_DETAIL_OPERATIONS_QUERY;
  const { pending, error, refresh } = useAccountData("operations", accountUUID, { query });
  const operations = useSelector(state =>
    accountUUID ? selectAccountOperations(state, accountUUID, query) : undefined,
  );
  const total = useSelector(state =>
    accountUUID ? selectAccountOperationsTotal(state, accountUUID, query) : undefined,
  );
  return { operations, total, pending, error, refresh };
}
