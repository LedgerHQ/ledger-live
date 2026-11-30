import React from "react";
import { IdCard } from "@ledgerhq/lumen-ui-react/symbols";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { SettingsDebugRowId, SettingsDebugViewProps } from "./SettingsDebug.types";

const ROW_ICONS = {
  userId: IdCard,
} as const satisfies Record<SettingsDebugRowId, unknown>;

export function SettingsDebugView({ rows, testID }: SettingsDebugViewProps) {
  return (
    <SettingsSection testID={testID}>
      {rows.map(({ id, ...row }) => {
        const Icon = ROW_ICONS[id];
        return <SettingsRow key={id} icon={<Icon size={24} />} {...row} />;
      })}
    </SettingsSection>
  );
}
