import React from "react";
import { StartTourTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import { useStartTourToolAdapter } from "./useStartTourToolAdapter";

export function StartTourToolScreen() {
  return (
    <SettingsScrollView>
      <StartTourTool {...useStartTourToolAdapter()} />
    </SettingsScrollView>
  );
}
