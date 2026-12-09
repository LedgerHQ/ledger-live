import React from "react";
import { SwapTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import { useSwapToolAdapter } from "./useSwapToolAdapter";

export function SwapToolScreen() {
  return (
    <SettingsScrollView>
      <SwapTool {...useSwapToolAdapter()} />
    </SettingsScrollView>
  );
}
