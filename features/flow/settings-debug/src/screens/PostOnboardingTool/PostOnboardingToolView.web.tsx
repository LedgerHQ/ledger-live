import React from "react";
import { NavBar, NavBarBackButton, NavBarTitle } from "@ledgerhq/lumen-ui-react";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { PostOnboardingToolViewProps } from "./PostOnboardingToolView.types";

export function PostOnboardingToolView({ groups, header, testID }: PostOnboardingToolViewProps) {
  return (
    <div className="flex flex-col gap-24" data-testid={testID}>
      {header && (
        <NavBar>
          <NavBarBackButton aria-label={header.backLabel} onClick={header.onBack} />
          <NavBarTitle>{header.title}</NavBarTitle>
        </NavBar>
      )}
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
