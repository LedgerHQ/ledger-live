import { useCallback, useMemo } from "react";
import { selectAccountDataStatus } from "@domain/entity-account-data";
import { selectAccountOperations } from "@domain/entity-account-operation";
import type { Account } from "@ledgerhq/types-live";
import { useSelector } from "LLD/hooks/redux";
import { lastSeenOperationDateSelector } from "~/renderer/reducers/history";
import type { State } from "~/renderer/reducers";
import type { OperationsPagination, OperationTableItem } from "../types";
import {
  compareOperationTableItems,
  toAccountDataOperationItems,
} from "../utils/accountDataOperationItems";
import { parseLastSeenMs } from "../utils/historyOperationItems";
import {
  operationsCutoff,
  withinCutoff,
  type LoadedOperationsWindow,
} from "../utils/operationsCutoff";
import { useAccountDataTargets, type AccountDataTarget } from "LLD/hooks/useAccountDataTargets";
import { useHistoryOperationFilter } from "./useHistoryOperationFilter";
import { useHistoryOperationItemsForRootAccounts } from "./useHistoryOperationItemsForRootAccounts";
import { useLoadMoreRegistry, type LoadMoreRegistry } from "./useLoadMoreRegistry";

const LEGACY_ONLY_TYPES = new Set(["NFT_IN", "NFT_OUT"]);

function rootAccountIdOf(item: OperationTableItem): string {
  return item.parentAccount?.id ?? item.account.id;
}

function oldestDateOf(operations: readonly { date: string }[] | undefined): number | undefined {
  if (!operations || operations.length === 0) return undefined;
  return Math.min(...operations.map(operation => Date.parse(operation.date)));
}

export function useAccountDataOperationItems(rootAccounts: Account[]): {
  items: OperationTableItem[];
  targets: AccountDataTarget[];
  pending: boolean;
  pagination: OperationsPagination;
  registry: LoadMoreRegistry;
} {
  const registry = useLoadMoreRegistry();
  const accountData = useSelector((state: State) => state.accountData);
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

  const servedTargets = useMemo(() => {
    const failed = new Set(failedAccountIds ? failedAccountIds.split("\0") : []);
    return targets.filter(target => !failed.has(target.account.id));
  }, [failedAccountIds, targets]);

  const { cutoff, frontier, loadingMore } = useMemo(() => {
    const windows: LoadedOperationsWindow[] = servedTargets.map(target => ({
      accountUUID: target.accountUUID,
      hasMore:
        selectAccountDataStatus({ accountData }, "operations", target.accountUUID)?.nextCursor !==
        undefined,
      oldestLoadedAt: oldestDateOf(
        selectAccountOperations({ accountOperations }, target.accountUUID),
      ),
    }));
    const anyNextPageInFlight = servedTargets.some(
      target =>
        selectAccountDataStatus({ accountData }, "operations", target.accountUUID)?.request
          ?.append === true,
    );
    return { ...operationsCutoff(windows), loadingMore: anyNextPageInFlight };
  }, [accountData, accountOperations, servedTargets]);

  const frontierKey = frontier.join("\n");
  const loadMore = useCallback(
    () => registry.loadMore(frontierKey ? (frontierKey.split("\n") as typeof frontier) : []),
    [frontierKey, registry],
  );
  const hasMore = frontier.length > 0;
  const pagination = useMemo(
    () => ({ hasMore, loadingMore, loadMore }),
    [hasMore, loadMore, loadingMore],
  );

  const items = useMemo(() => {
    const served = new Set(servedTargets.map(target => target.account.id));
    const stored = servedTargets.flatMap(target => {
      const operations = selectAccountOperations({ accountOperations }, target.accountUUID);
      if (!operations) return [];
      return toAccountDataOperationItems(target.account, operations, lastSeenTs, filterOperation);
    });
    const fromLegacy = legacyItems.filter(item => {
      const rootId = rootAccountIdOf(item);
      return !served.has(rootId) || LEGACY_ONLY_TYPES.has(item.type);
    });
    return withinCutoff([...stored, ...fromLegacy], cutoff).sort(compareOperationTableItems);
  }, [accountOperations, cutoff, filterOperation, lastSeenTs, legacyItems, servedTargets]);

  return { items, targets, pending, pagination, registry };
}
