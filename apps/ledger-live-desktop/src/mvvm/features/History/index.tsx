import React from "react";
import { USE_ACCOUNT_DATA_OPERATIONS } from "./constants";
import { AccountOperationsQueries } from "./components/AccountOperationsQueries";
import { HistoryView } from "./HistoryView";
import { useCardHistoryViewModel } from "./components/CardHistory/useCardHistoryViewModel";
import { useAccountDataHistoryOperations } from "./hooks/useAccountDataHistoryOperations";
import { useHistoryOperations } from "./hooks/useHistoryOperations";
import { useHistoryViewModel } from "./hooks/useHistoryViewModel";
import type { OperationsPagination, OperationTableItem } from "./types";

function HistoryScreen({
  operations,
  pending,
  pagination,
}: Readonly<{
  operations: OperationTableItem[];
  pending: boolean;
  pagination?: OperationsPagination;
}>) {
  const viewModel = useHistoryViewModel(operations, pending, pagination);
  const cardHistoryViewModel = useCardHistoryViewModel();

  return <HistoryView {...viewModel} cardHistoryViewModel={cardHistoryViewModel} />;
}

function LegacyHistory() {
  const operations = useHistoryOperations();
  return <HistoryScreen operations={operations} pending={false} />;
}

function AccountDataHistory() {
  const { operations, targets, pending, pagination, registry } = useAccountDataHistoryOperations();
  return (
    <>
      <AccountOperationsQueries targets={targets} registry={registry} />
      <HistoryScreen operations={operations} pending={pending} pagination={pagination} />
    </>
  );
}

const History = () => (USE_ACCOUNT_DATA_OPERATIONS ? <AccountDataHistory /> : <LegacyHistory />);

export default History;
