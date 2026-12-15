import { useMemo } from "react";
import { selectAccountDataStatus } from "@domain/entity-account-data";
import { selectAccountOperations } from "@domain/entity-account-operation";
import type { Account } from "@ledgerhq/types-live";
import { useSelector } from "LLD/hooks/redux";
import { lastSeenOperationDateSelector } from "~/renderer/reducers/history";
import type { State } from "~/renderer/reducers";
import type { OperationTableItem } from "../types";
import {
  compareOperationTableItems,
  toAccountDataOperationItems,
} from "../utils/accountDataOperationItems";
import { parseLastSeenMs } from "../utils/historyOperationItems";
import { useAccountDataTargets, type AccountDataTarget } from "LLD/hooks/useAccountDataTargets";
import { useHistoryOperationFilter } from "./useHistoryOperationFilter";
import { useHistoryOperationItemsForRootAccounts } from "./useHistoryOperationItemsForRootAccounts";

const LEGACY_ONLY_TYPES = new Set(["NFT_IN", "NFT_OUT"]);

function rootAccountIdOf(item: OperationTableItem): string {
  return item.parentAccount?.id ?? item.account.id;
}

export function useAccountDataOperationItems(rootAccounts: Account[]): {
  items: OperationTableItem[];
  targets: AccountDataTarget[];
  pending: boolean;
} {
  const accountOperations = useSelector((state: State) => state.accountOperations);
  const lastSeenTs = parseLastSeenMs(useSelector(lastSeenOperationDateSelector));
  const filterOperation = useHistoryOperationFilter();
  const targets = useAccountDataTargets(rootAccounts);
  const pending = useSelector((state: State) =>
    targets.some(target => {
      const stored = selectAccountOperations(state, target.accountUUID);
      if ((stored?.length ?? 0) > 0) return false;
      const status = selectAccountDataStatus(state, "operations", target.accountUUID);
      if (status?.request) return true;
      return status?.readAt === undefined && status?.error === undefined;
    }),
  );

  const failedAccountIds = useSelector((state: State) =>
    targets
      .filter(target => {
        if ((selectAccountOperations(state, target.accountUUID)?.length ?? 0) > 0) return false;
        return (
          selectAccountDataStatus(state, "operations", target.accountUUID)?.error !== undefined
        );
      })
      .map(target => target.account.id)
      .join("\0"),
  );
  const legacyItems = useHistoryOperationItemsForRootAccounts(rootAccounts);

  const items = useMemo(() => {
    const failed = new Set(failedAccountIds ? failedAccountIds.split("\0") : []);
    const served = new Set(
      targets.filter(target => !failed.has(target.account.id)).map(target => target.account.id),
    );
    const stored = targets.flatMap(target => {
      if (!served.has(target.account.id)) return [];
      const operations = selectAccountOperations({ accountOperations }, target.accountUUID);
      if (!operations) return [];
      return toAccountDataOperationItems(target.account, operations, lastSeenTs, filterOperation);
    });
    const fromLegacy = legacyItems.filter(item => {
      const rootId = rootAccountIdOf(item);
      return !served.has(rootId) || LEGACY_ONLY_TYPES.has(item.type);
    });
    return [...stored, ...fromLegacy].sort(compareOperationTableItems);
  }, [accountOperations, failedAccountIds, filterOperation, lastSeenTs, legacyItems, targets]);

  return { items, targets, pending };
}
