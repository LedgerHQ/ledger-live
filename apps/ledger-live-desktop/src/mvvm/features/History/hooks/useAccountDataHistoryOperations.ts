import { useMemo } from "react";
import type { OperationsPagination, OperationTableItem } from "../types";
import { scopeHistoryOperationItems } from "../utils/scopeHistoryOperationItems";
import { useAccountDataOperationItems } from "./useAccountDataOperationItems";
import type { AccountDataTarget } from "LLD/hooks/useAccountDataTargets";
import { useHistoryAccountScope } from "./useHistoryAccountScope";
import { useHistoryContact } from "./useHistoryContact";
import type { LoadMoreRegistry } from "./useLoadMoreRegistry";

export function useAccountDataHistoryOperations(): {
  operations: OperationTableItem[];
  targets: AccountDataTarget[];
  pending: boolean;
  pagination: OperationsPagination;
  registry: LoadMoreRegistry;
} {
  const contact = useHistoryContact();
  const { rootAccounts, operationAccountIds } = useHistoryAccountScope();
  const { items, targets, pending, pagination, registry } =
    useAccountDataOperationItems(rootAccounts);
  const operations = useMemo(
    () => scopeHistoryOperationItems(items, operationAccountIds, contact),
    [contact, items, operationAccountIds],
  );

  return { operations, targets, pending, pagination, registry };
}
