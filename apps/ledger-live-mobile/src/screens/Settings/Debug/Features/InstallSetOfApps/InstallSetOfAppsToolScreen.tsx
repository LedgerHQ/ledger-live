import React from "react";
import { SettingsScrollView } from "@features/flow-settings/native";
import { InstallSetOfAppsToolView } from "./InstallSetOfAppsToolView";
import { useInstallSetOfAppsToolViewModel } from "./useInstallSetOfAppsToolViewModel";

export function InstallSetOfAppsToolScreen() {
  return (
    <SettingsScrollView>
      <InstallSetOfAppsToolView {...useInstallSetOfAppsToolViewModel()} />
    </SettingsScrollView>
  );
}
