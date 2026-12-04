import React from "react";
import { SettingsDeveloper } from "@features/flow-settings-developer";
import { useMobileDeveloperSettingsPort } from "./useMobileDeveloperSettingsPort";

/** The Developer section of the new Settings on mobile. */
export function DeveloperSection() {
  const port = useMobileDeveloperSettingsPort();
  return <SettingsDeveloper port={port} testID="settings-developer" />;
}
