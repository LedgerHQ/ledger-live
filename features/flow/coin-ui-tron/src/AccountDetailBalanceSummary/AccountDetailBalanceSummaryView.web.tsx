import React from "react";
import {
  AccountBalanceSummary,
  type AccountBalanceSummaryProps,
} from "@features/flow-account-detail-balance-summary";

export function AccountDetailBalanceSummaryView(props: AccountBalanceSummaryProps) {
  return <AccountBalanceSummary {...props} />;
}
