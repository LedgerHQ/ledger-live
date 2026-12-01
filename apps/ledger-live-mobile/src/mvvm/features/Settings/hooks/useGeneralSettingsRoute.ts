import { useCallback } from "react";
import type { NavigationState, PartialState } from "@react-navigation/native";
import { useIsSettingsHomeEnabled } from "@features/flow-settings/native";
import { NavigatorName, ScreenName } from "~/const";

type NavigatorState = NavigationState | PartialState<NavigationState>;
type StackRoute = NavigatorState["routes"][number];

const NEW_GENERAL_ROUTE = {
  screen: ScreenName.SettingsSection,
  params: { section: "general" },
  pop: true,
} as const;

const LEGACY_GENERAL_ROUTE = { screen: ScreenName.GeneralSettings, pop: true } as const;

type GeneralSettingsRoute = typeof NEW_GENERAL_ROUTE | typeof LEGACY_GENERAL_ROUTE;

function isNewGeneralSection(route: StackRoute): boolean {
  const params: object | undefined = route.params;
  return (
    route.name === ScreenName.SettingsSection &&
    params !== undefined &&
    "section" in params &&
    params.section === "general"
  );
}

function findGeneralRouteInStack(parentState?: NavigatorState): GeneralSettingsRoute | null {
  const settingsRoutes =
    parentState?.routes.find(route => route.name === NavigatorName.Settings)?.state?.routes ?? [];
  const generalRoute = [...settingsRoutes]
    .reverse()
    .find(route => route.name === ScreenName.GeneralSettings || isNewGeneralSection(route));
  if (!generalRoute) return null;
  return generalRoute.name === ScreenName.GeneralSettings
    ? LEGACY_GENERAL_ROUTE
    : NEW_GENERAL_ROUTE;
}

/**
 * The General screen to go back to from Ledger Sync: the one already in the Settings stack,
 * otherwise the one of the Settings in use. `pop` goes back to it instead of stacking another one.
 */
export function useGeneralSettingsRoute(): (parentState?: NavigatorState) => GeneralSettingsRoute {
  const isSettingsHomeEnabled = useIsSettingsHomeEnabled();
  return useCallback(
    (parentState?: NavigatorState) =>
      findGeneralRouteInStack(parentState) ??
      (isSettingsHomeEnabled ? NEW_GENERAL_ROUTE : LEGACY_GENERAL_ROUTE),
    [isSettingsHomeEnabled],
  );
}
