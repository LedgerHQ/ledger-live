import React, { type ReactNode } from "react";
import { SettingsRouteView } from "./SettingsRouteView";
import { useSettingsRouteViewModel } from "./useSettingsRouteViewModel";

type SettingsRouteProps = Readonly<{ legacySettings: ReactNode }>;

export function SettingsRoute({ legacySettings }: SettingsRouteProps) {
  return <SettingsRouteView {...useSettingsRouteViewModel()} legacySettings={legacySettings} />;
}
