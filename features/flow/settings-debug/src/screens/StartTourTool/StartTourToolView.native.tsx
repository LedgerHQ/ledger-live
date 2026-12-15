import React from "react";
import { Compass } from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { useStartTourToolViewModel } from "./useStartTourToolViewModel";

export function StartTourToolView({
  rows,
}: Readonly<ReturnType<typeof useStartTourToolViewModel>>) {
  return (
    <SettingsSection>
      {rows.map(({ id, title, description, onSelect }) => (
        <SettingsRow
          key={id}
          title={title}
          description={description}
          icon={<Compass size={24} color="base" />}
          trailing={{ type: "chevron", onSelect }}
        />
      ))}
    </SettingsSection>
  );
}
