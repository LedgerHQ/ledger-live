import { Track } from "@shared/analytics-react";
import React from "react";
import { useTranslation } from "~/context/Locale";
import { useSelector, useDispatch } from "~/context/hooks";
import { Switch } from "@ledgerhq/native-ui";
import SettingsRow from "~/components/SettingsRow";
import { setReportErrors } from "~/actions/settings";
import { reportErrorsEnabledSelector } from "~/reducers/settings";

const ReportErrorsRow = () => {
  const { t } = useTranslation();

  const reportErrorsEnabled: boolean = useSelector(reportErrorsEnabledSelector);
  const dispatch = useDispatch();

  const title = t("settings.display.reportErrors");

  return (
    <>
      <Track event={reportErrorsEnabled ? "EnableReportBug" : "DisableReportBug"} onUpdate />
      <SettingsRow
        event="ReportErrorsRow"
        title={title}
        desc={t("settings.display.reportErrorsDesc")}
      >
        <Switch
          accessibilityLabel={title}
          checked={reportErrorsEnabled}
          onChange={value => dispatch(setReportErrors(value))}
        />
      </SettingsRow>
    </>
  );
};

export default ReportErrorsRow;
