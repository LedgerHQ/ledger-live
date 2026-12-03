import { useCallback, useMemo } from "react";
import { useSettingsLabels } from "../../copy/useSettingsLabels";
import {
  SETTINGS_SECTIONS,
  isSettingsSectionAvailable,
  resolveSettingsSection,
  type SettingsSectionId,
} from "../../logic/settingsSections";

type SettingsPageViewModelInput = Readonly<{
  selectedSection: SettingsSectionId;
  onSelectSection: (section: SettingsSectionId) => void;
  /** Shows the developer sections, e.g. Debug. Off by default. */
  developerMode?: boolean;
}>;

export type SettingsPageTab = Readonly<{ id: SettingsSectionId; label: string }>;

export type SettingsPageViewModel = Readonly<{
  title: string;
  tabs: readonly SettingsPageTab[];
  selectedSection: SettingsSectionId;
  onSelectTab: (tabId: string) => void;
}>;

export function useSettingsPageViewModel({
  selectedSection,
  onSelectSection,
  developerMode = false,
}: SettingsPageViewModelInput): SettingsPageViewModel {
  const labels = useSettingsLabels();
  const tabs = useMemo(
    () =>
      SETTINGS_SECTIONS.filter(id => isSettingsSectionAvailable(id, developerMode)).map(id => ({
        id,
        label: labels.sections[id],
      })),
    [labels, developerMode],
  );
  const onSelectTab = useCallback(
    (tabId: string) => onSelectSection(resolveSettingsSection(tabId)),
    [onSelectSection],
  );

  return { title: labels.title, tabs, selectedSection, onSelectTab };
}
