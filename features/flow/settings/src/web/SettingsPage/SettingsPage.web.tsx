import React, { type ReactNode } from "react";
import type { SettingsSectionId } from "../../logic/settingsSections";
import { SettingsPageView } from "./SettingsPageView";
import { useSettingsPageViewModel } from "./useSettingsPageViewModel";

export type SettingsPageProps = Readonly<{
  selectedSection: SettingsSectionId;
  onSelectSection: (section: SettingsSectionId) => void;
  /** Shows the developer sections, e.g. Debug. Off by default. */
  developerMode?: boolean;
  children: ReactNode;
  testID?: string;
}>;

export function SettingsPage({
  selectedSection,
  onSelectSection,
  developerMode,
  children,
  testID,
}: SettingsPageProps) {
  const viewModel = useSettingsPageViewModel({ selectedSection, onSelectSection, developerMode });
  return (
    <SettingsPageView {...viewModel} testID={testID}>
      {children}
    </SettingsPageView>
  );
}
