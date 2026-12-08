import React from "react";
import { NavBarTitle, Pressable } from "@ledgerhq/lumen-ui-rnative";
import { useSettingsHomeTitleViewModel } from "./useSettingsHomeTitleViewModel";

export type SettingsHomeTitleProps = Readonly<{
  title: string;
  /** Called on the fifth tap on the title. */
  onUnlockDeveloperTools: () => void;
  testID?: string;
}>;

/** The Settings home title of the nav bar, which unlocks the developer tools on its fifth tap. */
export function SettingsHomeTitle({
  title,
  onUnlockDeveloperTools,
  testID,
}: SettingsHomeTitleProps) {
  const { onPress } = useSettingsHomeTitleViewModel({ onUnlockDeveloperTools });
  return (
    <Pressable onPress={onPress} accessibilityRole="header" testID={testID}>
      <NavBarTitle testID="navigation-header-title">{title}</NavBarTitle>
    </Pressable>
  );
}
