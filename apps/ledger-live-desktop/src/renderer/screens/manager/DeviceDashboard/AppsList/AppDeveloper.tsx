import React from "react";
import { useTranslation } from "react-i18next";
import { Building, CheckmarkCircleFill } from "@ledgerhq/lumen-ui-react/symbols";
import type { App } from "@ledgerhq/types-live";
import { isLedgerApp } from "@ledgerhq/live-common/apps/developer";

type Props = {
  app: Pick<App, "authorName">;
};

/** Who develops the app: Ledger (check icon) or a community developer (building icon). */
const AppDeveloper = ({ app }: Props) => {
  const { t } = useTranslation();
  const isLedger = isLedgerApp(app);
  const label = app.authorName?.trim() || t("manager.applist.item.communityApp");

  return (
    <div className="flex min-w-0 items-center gap-8" data-testid="manager-app-developer">
      {isLedger ? (
        <CheckmarkCircleFill size={16} className="shrink-0 text-interactive" />
      ) : (
        <Building size={16} className="shrink-0 text-muted" />
      )}
      <span className="truncate body-3 text-muted">{label}</span>
    </div>
  );
};

export default AppDeveloper;
