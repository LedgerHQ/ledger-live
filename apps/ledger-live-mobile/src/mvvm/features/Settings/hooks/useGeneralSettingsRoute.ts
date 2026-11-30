import { useIsSettingsHomeEnabled } from "@features/flow-settings/native";
import { ScreenName } from "~/const";

const NEW_GENERAL_ROUTE = {
  screen: ScreenName.SettingsSection,
  params: { section: "general" },
} as const;

const LEGACY_GENERAL_ROUTE = { screen: ScreenName.GeneralSettings } as const;

/** The General screen of the Settings in use, to go back to it from Ledger Sync. */
export function useGeneralSettingsRoute() {
  return useIsSettingsHomeEnabled() ? NEW_GENERAL_ROUTE : LEGACY_GENERAL_ROUTE;
}
