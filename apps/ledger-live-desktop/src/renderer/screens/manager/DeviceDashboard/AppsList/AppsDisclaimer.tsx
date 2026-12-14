import React from "react";
import { useTranslation } from "react-i18next";

/** Legal disclaimer about community apps, pinned to the bottom of the apps section. */
const AppsDisclaimer = () => {
  const { t } = useTranslation();

  return (
    <p className="px-16 pt-12 body-3 text-muted-subtle" data-testid="manager-apps-disclaimer">
      {`${t("manager.applist.communityDisclaimer.availability")} ${t(
        "manager.applist.communityDisclaimer.liability",
      )}`}
    </p>
  );
};

export default AppsDisclaimer;
