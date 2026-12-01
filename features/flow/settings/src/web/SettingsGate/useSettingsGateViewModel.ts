import { useEffect } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { getSettingsRoute, type SettingsRoute } from "../../logic/settingsRoute";
import {
  DEFAULT_SETTINGS_SECTION,
  isSettingsSectionAvailable,
  type SettingsSectionId,
} from "../../logic/settingsSections";

export type SettingsGateViewModelParams = Readonly<{
  subPath: string;
  developerToolsUnlocked: boolean;
  onUnavailableSection?: (fallback: SettingsSectionId) => void;
}>;

/** The route to show: the section of the address, or General when that section is unavailable. */
export function useSettingsGateViewModel({
  subPath,
  developerToolsUnlocked,
  onUnavailableSection,
}: SettingsGateViewModelParams): SettingsRoute {
  const newSettings = useFeature("newSettings");
  const route = getSettingsRoute(subPath, newSettings?.enabled ?? false);
  const isRequestedSectionUnavailable =
    !route.showLegacySettings &&
    !route.standalonePage &&
    !isSettingsSectionAvailable(route.selectedSection, developerToolsUnlocked);

  useEffect(() => {
    if (isRequestedSectionUnavailable) onUnavailableSection?.(DEFAULT_SETTINGS_SECTION);
  }, [isRequestedSectionUnavailable, onUnavailableSection]);

  return isRequestedSectionUnavailable
    ? { ...route, selectedSection: DEFAULT_SETTINGS_SECTION }
    : route;
}
