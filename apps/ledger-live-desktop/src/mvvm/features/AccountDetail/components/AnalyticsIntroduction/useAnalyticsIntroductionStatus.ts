import type { AccountUUID } from "@domain/entity-account";
import { useAccountDetailAnalyticsBannerFeature } from "@features/flow-account-detail";
import {
  hasConfirmedAccountHistory,
  type AccountAnalyticsIntroductionStatus,
} from "@features/flow-account-detail-analytics-notice";
import {
  selectAccountAnalyticsIntroductionDismissed,
  selectAccountAnalyticsIntroductionEligible,
} from "@features/flow-account-detail-analytics-notice/state";
import { useSelector } from "LLD/hooks/redux";
import { useAccountOperations } from "../../hooks/useAccountReads";

export function useAnalyticsIntroductionStatus(
  accountUUID: AccountUUID,
): AccountAnalyticsIntroductionStatus {
  const isEnabled = useAccountDetailAnalyticsBannerFeature();
  const isEligible = useSelector(selectAccountAnalyticsIntroductionEligible);
  const hasDismissed = useSelector(selectAccountAnalyticsIntroductionDismissed);
  const { operations } = useAccountOperations(accountUUID);
  const hasConfirmedHistory = hasConfirmedAccountHistory(
    { operations: operations ?? [] },
    ({ confirmed }) => confirmed,
  );
  return { isEnabled, isEligible, hasConfirmedHistory, hasDismissed };
}
