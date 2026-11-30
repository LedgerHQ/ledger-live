import React from "react";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { SettingsDebugViewProps } from "./SettingsDebug.types";

export function SettingsDebugView({ rows, testID }: SettingsDebugViewProps) {
  return (
    <SettingsSection testID={testID}>
      {rows.map(({ id, ...row }) => (
        <SettingsRow key={id} {...row} />
      ))}
    </SettingsSection>
  );
}
