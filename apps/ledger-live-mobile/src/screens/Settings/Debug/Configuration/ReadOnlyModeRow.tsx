import { Track } from "@shared/analytics-react";
import React from "react";
import { useSelector, useDispatch } from "~/context/hooks";
import SettingsRow from "~/components/SettingsRow";
import { forceSetReadOnlyMode } from "~/actions/settings";
import { reboot } from "~/actions/appstate";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import Switch from "~/components/Switch";

const ReadOnlyModeRow = () => {
  const dispatch = useDispatch();

  const readOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector);

  const setReadOnlyModeAndReset = (enabled: boolean) => {
    dispatch(forceSetReadOnlyMode(enabled));
    dispatch(reboot());
  };

  return (
    <SettingsRow
      event="ReadOnlyModeRow"
      title="ReadOnly mode"
      desc="Readonly mode for testing, relaunch to refresh topbar"
    >
      <Track event={readOnlyModeEnabled ? "EnableReadOnlyMode" : "DisableReadOnlyMode"} onUpdate />
      <Switch value={readOnlyModeEnabled} onValueChange={setReadOnlyModeAndReset} />
    </SettingsRow>
  );
};

export default ReadOnlyModeRow;
