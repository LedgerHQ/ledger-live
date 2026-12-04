import React from "react";
import { View } from "react-native";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { PostOnboardingToolViewProps } from "./PostOnboardingToolView.types";

const GROUP_SPACING = 24;

export function PostOnboardingToolView({ groups, testID }: PostOnboardingToolViewProps) {
  return (
    <View style={{ gap: GROUP_SPACING }} testID={testID}>
      {groups.map(({ id, title, rows }) => (
        <SettingsSection key={id} title={title}>
          {rows.map(({ id: rowId, ...row }) => (
            <SettingsRow key={rowId} {...row} />
          ))}
        </SettingsSection>
      ))}
    </View>
  );
}
