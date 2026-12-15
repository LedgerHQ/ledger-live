import React, { useMemo, type ReactNode } from "react";
import { USE_ACCOUNT_DATA_OPERATIONS } from "LLD/features/History/constants";
import { AccountOperationsQueries } from "LLD/features/History/components/AccountOperationsQueries";
import { useAccountDataOperationItems } from "LLD/features/History/hooks/useAccountDataOperationItems";
import { useAutoLoadMore } from "LLD/features/History/hooks/useAutoLoadMore";
import { filterOperationTableItemsByAllowedAccountIds } from "LLD/features/History/utils/accountScopeForHistory";
import { OperationsSkeleton } from "../OperationsSkeleton";
import { RecentTransactionsView } from "./RecentTransactionsView";
import { useRecentAccountScope } from "./useRecentAccountScope";
import {
  RECENT_TRANSACTIONS_COUNT,
  useRecentTransactionItems,
  useRecentTransactionsViewModel,
  type RecentTransactionsParams,
  type RecentTransactionsViewModel,
} from "./useRecentTransactionsViewModel";

export type RecentTransactionsProps = RecentTransactionsParams &
  Readonly<{
    title: string;
    testIdPrefix: string;
    fallback?: ReactNode;
  }>;

function RecentTransactionsScreen({
  title,
  testIdPrefix,
  fallback,
  viewModel,
}: Readonly<{
  title: string;
  testIdPrefix: string;
  fallback: ReactNode;
  viewModel: RecentTransactionsViewModel;
}>) {
  if (viewModel.pending && !viewModel.visible) return <OperationsSkeleton />;
  if (!viewModel.visible) return <>{fallback}</>;

  return (
    <RecentTransactionsView
      title={title}
      testIdPrefix={testIdPrefix}
      table={viewModel.table}
      onRowClick={viewModel.onRowClick}
      onSeeAll={viewModel.onSeeAll}
    />
  );
}

function LegacyRecentTransactions({
  title,
  testIdPrefix,
  fallback = null,
  ...params
}: RecentTransactionsProps) {
  const items = useRecentTransactionItems(params.accountIds);
  const viewModel = useRecentTransactionsViewModel({ ...params, items, pending: false });
  return (
    <RecentTransactionsScreen
      title={title}
      testIdPrefix={testIdPrefix}
      fallback={fallback}
      viewModel={viewModel}
    />
  );
}

function AccountDataRecentTransactions({
  title,
  testIdPrefix,
  fallback = null,
  ...params
}: RecentTransactionsProps) {
  const { allowedAccountIds, rootAccounts } = useRecentAccountScope(params.accountIds);
  const { items, targets, pending, pagination, registry } =
    useAccountDataOperationItems(rootAccounts);
  const scopedItems = useMemo(
    () => filterOperationTableItemsByAllowedAccountIds(items, allowedAccountIds),
    [allowedAccountIds, items],
  );
  const loadingMore = useAutoLoadMore(pagination, {
    wanted: scopedItems.length < RECENT_TRANSACTIONS_COUNT,
    itemCount: scopedItems.length,
  });
  const viewModel = useRecentTransactionsViewModel({
    ...params,
    items: scopedItems,
    pending: pending || loadingMore,
  });
  return (
    <>
      <AccountOperationsQueries targets={targets} registry={registry} />
      <RecentTransactionsScreen
        title={title}
        testIdPrefix={testIdPrefix}
        fallback={fallback}
        viewModel={viewModel}
      />
    </>
  );
}

export function RecentTransactions(props: RecentTransactionsProps) {
  return USE_ACCOUNT_DATA_OPERATIONS ? (
    <AccountDataRecentTransactions {...props} />
  ) : (
    <LegacyRecentTransactions {...props} />
  );
}
