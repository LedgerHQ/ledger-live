import React from "react";
import type { CoinUI } from "@features/platform-coin-ui";
import { AccountDetailBalanceSummaryView } from "./AccountDetailBalanceSummaryView";
import { useAccountDetailBalanceSummaryViewModel } from "./useAccountDetailBalanceSummaryViewModel";

type Slot = NonNullable<NonNullable<CoinUI["accountDetail"]>["BalanceSummary"]>;

export function createAccountDetailBalanceSummary(): Slot {
  return function AccountDetailBalanceSummary({ discreetMode, ...props }) {
    const viewProps = useAccountDetailBalanceSummaryViewModel(props, discreetMode);
    return viewProps ? <AccountDetailBalanceSummaryView {...viewProps} /> : null;
  };
}
