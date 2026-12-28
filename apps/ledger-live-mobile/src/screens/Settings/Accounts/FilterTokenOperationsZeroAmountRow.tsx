import React, { memo, useCallback } from "react";
import { useTranslation } from "~/context/Locale";
import { useSelector, useDispatch } from "~/context/hooks";
import { Switch } from "@ledgerhq/native-ui";
import { setFilterTokenOperationsZeroAmount } from "~/actions/settings";
import SettingsRow from "~/components/SettingsRow";
import { filterTokenOperationsZeroAmountEnabledSelector } from "~/reducers/settings";

function FilterTokenOperationsZeroAmountRow() {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const filterTokenOperationsZeroAmountEnabled = useSelector(
    filterTokenOperationsZeroAmountEnabledSelector,
  );

  const onChange = useCallback(
    (enabled: boolean) => {
      dispatch(setFilterTokenOperationsZeroAmount(enabled));
    },
    [dispatch],
  );

  const title = t("settings.display.filterTokenOperationsZeroAmount");

  return (
    <SettingsRow
      event="FilterTokenOperationsZeroAmountRow"
      title={title}
      desc={t("settings.display.filterTokenOperationsZeroAmountDesc")}
    >
      <Switch
        accessibilityLabel={title}
        checked={filterTokenOperationsZeroAmountEnabled}
        onChange={onChange}
      />
    </SettingsRow>
  );
}

export default memo(FilterTokenOperationsZeroAmountRow);
