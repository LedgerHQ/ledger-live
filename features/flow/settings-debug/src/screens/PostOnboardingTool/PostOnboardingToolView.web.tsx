import React from "react";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { PostOnboardingToolViewProps } from "./PostOnboardingToolView.types";

export function PostOnboardingToolView({ groups, testID }: PostOnboardingToolViewProps) {
  return (
    <div className="flex flex-col gap-24" data-testid={testID}>
      {groups.map(({ id, title, rows }) => (
        <SettingsSection key={id} title={title}>
          {rows.map(({ id: rowId, ...row }) => (
            <SettingsRow key={rowId} {...row} />
          ))}
        </SettingsSection>
      ))}
    </div>
  );
}
