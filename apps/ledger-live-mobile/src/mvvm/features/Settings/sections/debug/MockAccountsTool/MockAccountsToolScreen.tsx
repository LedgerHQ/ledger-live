import React from "react";
import { MockAccountsTool } from "@features/flow-settings-debug";
import { SettingsScrollView } from "@features/flow-settings/native";
import { useMockAccountsToolAdapter } from "./useMockAccountsToolAdapter";

export function MockAccountsToolScreen() {
  return (
    <SettingsScrollView>
      <MockAccountsTool port={useMockAccountsToolAdapter()} />
    </SettingsScrollView>
  );
}
