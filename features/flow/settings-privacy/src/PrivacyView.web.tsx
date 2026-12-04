import React from "react";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import { TrackScreen } from "@shared/analytics-react";
import { PrivacyRowIcon } from "./components/PrivacyRowIcon/PrivacyRowIcon";
import { PrivacyStateEvents } from "./components/PrivacyStateEvents/PrivacyStateEvents";
import type { PrivacyViewProps } from "./Privacy.types";

export function PrivacyView({ rows, stateEvents, testID }: PrivacyViewProps) {
  return (
    <SettingsSection testID={testID}>
      <TrackScreen category="Settings" name="Privacy" />
      {rows.map(({ id, ...row }) => (
        <SettingsRow key={id} {...row} icon={<PrivacyRowIcon id={id} />} />
      ))}
      <PrivacyStateEvents events={stateEvents} />
    </SettingsSection>
  );
}
