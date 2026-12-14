import React from "react";
import { LottieTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import { useLottieToolAdapter } from "./useLottieToolAdapter";

export function LottieToolScreen() {
  return (
    <SettingsScrollView>
      <LottieTool {...useLottieToolAdapter()} />
    </SettingsScrollView>
  );
}
