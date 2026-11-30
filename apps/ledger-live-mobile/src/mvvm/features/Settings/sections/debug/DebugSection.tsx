import React from "react";
import { SettingsDebug } from "@features/flow-settings-debug";
import { TrackScreen } from "@shared/analytics-react";
import { useDebugSettingsAdapter } from "./useDebugSettingsAdapter";

/** The Debug section of the new Settings on mobile, opened from the Debug row of the home. */
export function DebugSection() {
  const port = useDebugSettingsAdapter();
  return (
    <>
      <TrackScreen category="Settings" name="Debug" />
      <SettingsDebug port={port} testID="settings-debug" />
    </>
  );
}
