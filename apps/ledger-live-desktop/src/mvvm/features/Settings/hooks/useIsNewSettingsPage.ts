import { useSelector } from "LLD/hooks/redux";
import { matchPath } from "react-router";
import { useSettingsGateViewModel } from "@features/flow-settings/web";
import { developerModeSelector } from "~/renderer/reducers/settings";
import { SETTINGS_ROUTE_PATH } from "../routes";

/** Whether the pathname is displayed by the new Settings (flag ON, not a legacy-only section). */
export function useIsNewSettingsPage(pathname: string): boolean {
  const settingsMatch = matchPath(SETTINGS_ROUTE_PATH, pathname);
  const developerMode = useSelector(developerModeSelector);
  const { showLegacySettings } = useSettingsGateViewModel({
    subPath: settingsMatch?.params["*"] ?? "",
    developerMode,
  });
  return settingsMatch !== null && !showLegacySettings;
}
