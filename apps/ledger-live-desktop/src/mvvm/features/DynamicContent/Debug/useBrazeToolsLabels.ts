import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { BrazeToolsTab } from "./BrazeToolsDialog.types";

/** The wording of the tool lives under one prefix of the desktop catalog. */
export function useBrazeToolsLabels() {
  const { t } = useTranslation();
  return useMemo(() => {
    const modal = (key: string, options?: Record<string, unknown>) =>
      t(`settings.developer.brazeTools.modal.${key}`, options);
    const tabs: Record<BrazeToolsTab, string> = {
      Inspect: modal("tabs.inspect"),
      NotificationContentCard: modal("tabs.notification"),
      ActionContentCard: modal("tabs.action"),
      PortfolioContentCard: modal("tabs.portfolio"),
      BottomPortfolioContentCard: modal("tabs.bottomPortfolio"),
      CategoryContentCard: modal("tabs.carousel"),
    };
    return { modal, tabs };
  }, [t]);
}
