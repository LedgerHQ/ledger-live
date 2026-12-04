import React from "react";
import { AccountBalanceSummary } from "@features/flow-account-detail-balance-summary";
import type { CoinUI } from "@features/platform-coin-ui";
import { useAccountDetailBalanceSummaryViewModel } from "./useAccountDetailBalanceSummaryViewModel";

type Slot = NonNullable<NonNullable<CoinUI["accountDetail"]>["BalanceSummary"]>;

export function createAccountDetailBalanceSummary(): Slot {
  return function AccountDetailBalanceSummary({ discreetMode, ...props }) {
    const viewProps = useAccountDetailBalanceSummaryViewModel(props, discreetMode);
    return viewProps ? <AccountBalanceSummary {...viewProps} /> : null;
  };
}
