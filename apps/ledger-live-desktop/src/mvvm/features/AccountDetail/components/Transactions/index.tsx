import React from "react";
import { useTranslation } from "react-i18next";
import type { AccountDetailTarget } from "../../types";
import { TransactionsView } from "./TransactionsView";
import { useTransactionsViewModel } from "./useTransactionsViewModel";

type Props = Readonly<{ target: AccountDetailTarget }>;

export function Transactions({ target }: Props) {
  const { t } = useTranslation();
  const viewModel = useTransactionsViewModel(target);

  if (viewModel.items.length === 0) return null;

  return (
    <TransactionsView
      title={t("history.title")}
      testIdPrefix="account-detail-transactions"
      {...viewModel}
    />
  );
}
