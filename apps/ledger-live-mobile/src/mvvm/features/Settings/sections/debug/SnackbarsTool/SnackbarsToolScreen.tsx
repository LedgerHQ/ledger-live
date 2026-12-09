import React from "react";
import { SnackbarsTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import { useSnackbarsToolAdapter } from "./useSnackbarsToolAdapter";

export function SnackbarsToolScreen() {
  return (
    <SettingsScrollView>
      <SnackbarsTool {...useSnackbarsToolAdapter()} />
    </SettingsScrollView>
  );
}
