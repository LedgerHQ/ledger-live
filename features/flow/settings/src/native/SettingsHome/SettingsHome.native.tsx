import React, { type ReactNode } from "react";
import type { SettingsHomeSectionId } from "../../logic/settingsHomeSections";
import type { SettingsHomeDevTools } from "./SettingsHomeDevTools";
import { SettingsHomeView } from "./SettingsHomeView";
import { useSettingsHomeViewModel } from "./useSettingsHomeViewModel";

export type SettingsHomeProps = Readonly<{
  onSelectSection: (section: SettingsHomeSectionId) => void;
  /** Rows to the developer tools, after the sections. */
  devTools?: SettingsHomeDevTools;
  /** Shown above the section rows. */
  banner?: ReactNode;
  testID?: string;
}>;

/** Mobile Settings home: one row per section, each opening its screen. */
export function SettingsHome({ onSelectSection, devTools, banner, testID }: SettingsHomeProps) {
  return (
    <SettingsHomeView
      {...useSettingsHomeViewModel({ onSelectSection, devTools })}
      banner={banner}
      testID={testID}
    />
  );
}
