import React from "react";
import type { TransactionsAlertsToolProps } from "./TransactionsAlertsTool.types";
import { TransactionsAlertsToolView } from "./TransactionsAlertsToolView";
import { useTransactionsAlertsToolViewModel } from "./useTransactionsAlertsToolViewModel";

export function TransactionsAlertsTool(props: TransactionsAlertsToolProps) {
  return <TransactionsAlertsToolView {...useTransactionsAlertsToolViewModel(props)} />;
}
