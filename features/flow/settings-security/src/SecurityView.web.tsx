import React from "react";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import { TrackScreen } from "@shared/analytics-react";
import { SecurityRowIcon } from "./components/SecurityRowIcon/SecurityRowIcon";
import type { SecurityViewProps } from "./Security.types";

export function SecurityView({ rows, testID }: SecurityViewProps) {
  return (
    <SettingsSection testID={testID}>
      <TrackScreen category="Settings" name="Security" />
      {rows.map(({ id, biometricKind, ...row }) => (
        <SettingsRow
          key={id}
          {...row}
          icon={<SecurityRowIcon id={id} biometricKind={biometricKind} />}
        />
      ))}
    </SettingsSection>
  );
}
