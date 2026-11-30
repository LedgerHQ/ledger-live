import { useEffect, useRef } from "react";
import type { AccountUUID } from "@domain/entity-account";
import {
  ACCOUNT_DETAIL_PAGES,
  accountPageViewProps,
  accountTrackingProps,
} from "@features/flow-account-detail";
import { shouldShowAccountAnalyticsIntroduction } from "@features/flow-account-detail-analytics-notice";
import { getCurrentTrackingPage, trackPage } from "@shared/analytics";
import { useAnalyticsIntroductionStatus } from "../components/AnalyticsIntroduction/useAnalyticsIntroductionStatus";
import type { AccountDetailTarget } from "../types";
import { getAccountTrackingFacts } from "../utils/accountTracking";
import { useAccountBalances, useAccountOperations } from "./useAccountReads";

/** Sends `Page Account` once per visit of an account, not again when its operations sync. */
export function useAccountPageTracking(target: AccountDetailTarget): void {
  const { accountUUID } = target;
  const trackedAccountUUID = useRef<AccountUUID | undefined>(undefined);
  const hasAnalyticsBanner = shouldShowAccountAnalyticsIntroduction(
    useAnalyticsIntroductionStatus(accountUUID),
  );
  const { operations, total } = useAccountOperations(accountUUID);
  const { rows } = useAccountBalances(accountUUID);
  const operationsCount = total ?? operations?.length;
  const hasTokens = rows === undefined ? undefined : rows.length > 1;

  useEffect(() => {
    if (trackedAccountUUID.current === accountUUID) return;
    if (operationsCount === undefined || hasTokens === undefined) return;
    trackedAccountUUID.current = accountUUID;

    const facts = getAccountTrackingFacts(target);
    const source = getCurrentTrackingPage();

    trackPage(
      {
        category: ACCOUNT_DETAIL_PAGES.account,
        props: source
          ? accountPageViewProps({
              ...facts,
              source,
              operationsCount,
              hasTokens,
              hasAnalyticsBanner,
            })
          : { ...accountTrackingProps(facts), operationsCount, hasTokens, hasAnalyticsBanner },
      },
      { updateRoutes: true, refreshSource: true },
    );
  }, [accountUUID, target, operationsCount, hasTokens, hasAnalyticsBanner]);
}
