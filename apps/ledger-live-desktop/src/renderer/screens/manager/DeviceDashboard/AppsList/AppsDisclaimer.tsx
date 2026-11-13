import React from "react";
import { useTranslation } from "react-i18next";

/** Legal disclaimer about community apps, always shown under the apps section. */
const AppsDisclaimer = () => {
  const { t } = useTranslation();

  return (
    <p className="mt-12 px-16 body-3 text-muted" data-testid="manager-apps-disclaimer">
      {`${t("manager.applist.communityDisclaimer.availability")} ${t(
        "manager.applist.communityDisclaimer.liability",
      )}`}
    </p>
  );
};

export default AppsDisclaimer;
