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
  developerMode: boolean;
  onReplaceSection?: (section: SettingsSectionId) => void;
}>;

/**
 * The route to show: the section of the address, the new section of a legacy address, or General
 * when that section is unavailable. The app replaces the address in the last two cases.
 */
export function useSettingsGateViewModel({
  subPath,
  developerMode,
  onReplaceSection,
}: SettingsGateViewModelParams): SettingsRoute {
  const newSettings = useFeature("newSettings");
  const route = getSettingsRoute(subPath, newSettings?.enabled ?? false);
  const isRequestedSectionUnavailable =
    !route.showLegacySettings &&
    !route.standalonePage &&
    !isSettingsSectionAvailable(route.selectedSection, developerMode);
  const replaceWith = isRequestedSectionUnavailable ? DEFAULT_SETTINGS_SECTION : route.replaceWith;

  useEffect(() => {
    if (replaceWith) onReplaceSection?.(replaceWith);
  }, [replaceWith, onReplaceSection]);

  return isRequestedSectionUnavailable
    ? { ...route, selectedSection: DEFAULT_SETTINGS_SECTION, replaceWith }
    : route;
}
