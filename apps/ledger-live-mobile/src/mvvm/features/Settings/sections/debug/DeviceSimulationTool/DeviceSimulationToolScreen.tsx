import React from "react";
import { SettingsScrollView } from "@features/flow-settings/native";
import { DeviceSimulationToolView } from "./DeviceSimulationToolView";
import { useDeviceSimulationToolViewModel } from "./useDeviceSimulationToolViewModel";

export function DeviceSimulationToolScreen() {
  return (
    <SettingsScrollView>
      <DeviceSimulationToolView {...useDeviceSimulationToolViewModel()} />
    </SettingsScrollView>
  );
}
