import React, { memo, useCallback } from "react";
import { useTranslation } from "~/context/Locale";
import { useSelector, useDispatch } from "~/context/hooks";
import { Switch } from "@ledgerhq/native-ui";
import SettingsRow from "~/components/SettingsRow";
import { setHideEmptyTokenAccounts } from "~/actions/settings";
import { hideEmptyTokenAccountsEnabledSelector } from "~/reducers/settings";

function HideEmptyTokenAccountsRow() {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const hideEmptyTokenAccountsEnabled = useSelector(hideEmptyTokenAccountsEnabledSelector);

  const onChange = useCallback(
    (enabled: boolean) => {
      dispatch(setHideEmptyTokenAccounts(enabled));
    },
    [dispatch],
  );

  const title = t("settings.display.hideEmptyTokenAccounts");

  return (
    <SettingsRow
      event="HideEmptyTokenAccountsRow"
      title={title}
      desc={t("settings.display.hideEmptyTokenAccountsDesc")}
    >
      <Switch
        accessibilityLabel={title}
        checked={hideEmptyTokenAccountsEnabled}
        onChange={onChange}
      />
    </SettingsRow>
  );
}

export default memo(HideEmptyTokenAccountsRow);
