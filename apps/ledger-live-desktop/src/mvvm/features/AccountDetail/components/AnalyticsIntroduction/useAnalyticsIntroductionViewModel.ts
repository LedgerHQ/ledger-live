import { useCallback } from "react";
import { useNavigate } from "react-router";
import type { AccountAnalyticsIntroductionProps } from "@features/flow-account-detail-analytics-notice";
import { dismissAccountAnalyticsIntroduction } from "@features/flow-account-detail-analytics-notice/state";
import {
  ACCOUNT_DETAIL_BUTTONS,
  ACCOUNT_DETAIL_EVENTS,
  accountButtonClickedProps,
} from "@features/flow-account-detail";
import { track } from "@shared/analytics";
import { useDispatch } from "LLD/hooks/redux";
import type { AccountAnalyticsEntryState } from "LLD/features/Analytics/accountAnalyticsEntry";
import { getAccountUrl } from "~/renderer/utils";
import { useLegacyAccountId } from "../../hooks/legacy/useLegacyAccount";
import type { AccountDetailTarget } from "../../types";
import { getAccountTrackingFacts } from "../../utils/accountTracking";
import { useAnalyticsIntroductionStatus } from "./useAnalyticsIntroductionStatus";

export function useAnalyticsIntroductionViewModel(
  target: AccountDetailTarget,
): AccountAnalyticsIntroductionProps {
  const { accountUUID, currency } = target;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const status = useAnalyticsIntroductionStatus(accountUUID);
  const legacyAccountId = useLegacyAccountId(accountUUID);
  const onDismiss = useCallback(() => {
    dispatch(dismissAccountAnalyticsIntroduction());
  }, [dispatch]);
  const onOpenAnalytics = useCallback(() => {
    track(
      ACCOUNT_DETAIL_EVENTS.buttonClicked,
      accountButtonClickedProps(
        getAccountTrackingFacts(target),
        ACCOUNT_DETAIL_BUTTONS.analyticsBanner,
      ),
    );
    if (!legacyAccountId) return;
    const state: AccountAnalyticsEntryState = {
      accountAnalytics: {
        accountId: legacyAccountId,
        currencyId: currency.id,
        metric: "balance",
        backPath: getAccountUrl(legacyAccountId),
      },
    };
    navigate("/analytics", { state });
  }, [navigate, target, currency.id, legacyAccountId]);

  return { ...status, onDismiss, onOpenAnalytics };
}
