import React from "react";
import { SettingsSection } from "@features/flow-settings";
import { HelpRow } from "../HelpRow/HelpRow";
import type { HelpGroupProps } from "./HelpGroup.types";

export function HelpGroup({ group, slots }: HelpGroupProps) {
  return (
    <SettingsSection title={group.title} testID={`settings-help-group-${group.id}`}>
      {group.rows.map(row => (
        <HelpRow key={row.id} row={row} slots={slots} />
      ))}
    </SettingsSection>
  );
}
