import { useCallback } from "react";
import { useIsSettingsHomeEnabled } from "@features/flow-settings/native";
import { ScreenName } from "~/const";

const createNewGeneralRoute = () =>
  ({
    screen: ScreenName.SettingsSection,
    params: { section: "general" },
    pop: true,
  }) as const;

const createLegacyGeneralRoute = () => ({ screen: ScreenName.GeneralSettings, pop: true }) as const;

/**
 * The General screen of the Settings in use, to go back to from Ledger Sync. `pop` goes back to the
 * one already in the stack instead of stacking another one. Each call gives a new object, as React
 * Navigation skips params it already consumed.
 */
export function useGeneralSettingsRoute() {
  const isSettingsHomeEnabled = useIsSettingsHomeEnabled();
  return useCallback(
    () => (isSettingsHomeEnabled ? createNewGeneralRoute() : createLegacyGeneralRoute()),
    [isSettingsHomeEnabled],
  );
}
