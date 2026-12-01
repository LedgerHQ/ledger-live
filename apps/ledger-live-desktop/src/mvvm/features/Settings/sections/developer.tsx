import React from "react";
import { SettingsDeveloper } from "@features/flow-settings-developer";
import { TrackScreen } from "@shared/analytics-react";
import { useDesktopDeveloperPort } from "./useDesktopDeveloperPort";

/** The Developer section of the new Settings on desktop, shown in developer mode behind newSettings. */
export function DesktopDeveloperSection() {
  const port = useDesktopDeveloperPort();
  return (
    <>
      <TrackScreen category="Settings" name="Developer" />
      <SettingsDeveloper port={port} testID="settings-developer" />
    </>
  );
}
