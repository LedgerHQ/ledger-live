import React from "react";
import { AccountAnalyticsIntroduction } from "@features/flow-account-detail-analytics-notice";
import type { AccountDetailTarget } from "../../types";
import { useAnalyticsIntroductionViewModel } from "./useAnalyticsIntroductionViewModel";

type Props = Readonly<{ target: AccountDetailTarget }>;

export function AnalyticsIntroduction({ target }: Props) {
  return (
    <AccountAnalyticsIntroduction
      {...useAnalyticsIntroductionViewModel(target)}
      testID="account-analytics-introduction"
    />
  );
}
