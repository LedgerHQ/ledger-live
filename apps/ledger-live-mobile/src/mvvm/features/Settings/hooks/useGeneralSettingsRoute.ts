import { useCallback } from "react";
import type { NavigationState, PartialState } from "@react-navigation/native";
import { useIsSettingsHomeEnabled } from "@features/flow-settings/native";
import { NavigatorName, ScreenName } from "~/const";

type NavigatorState = NavigationState | PartialState<NavigationState>;
type StackRoute = NavigatorState["routes"][number];

const createNewGeneralRoute = () =>
  ({
    screen: ScreenName.SettingsSection,
    params: { section: "general" },
    pop: true,
  }) as const;

const createLegacyGeneralRoute = () => ({ screen: ScreenName.GeneralSettings, pop: true }) as const;

type GeneralSettingsRoute =
  | ReturnType<typeof createNewGeneralRoute>
  | ReturnType<typeof createLegacyGeneralRoute>;

function toGeneralRoute(route: StackRoute): GeneralSettingsRoute | null {
  if (route.name === ScreenName.GeneralSettings) return createLegacyGeneralRoute();
  if (route.name !== ScreenName.SettingsSection) return null;
  const params: unknown = route.params;
  const isGeneralSection =
    typeof params === "object" &&
    params !== null &&
    "section" in params &&
    params.section === "general";
  return isGeneralSection ? createNewGeneralRoute() : null;
}

function findGeneralRouteInStack(parentState?: NavigatorState): GeneralSettingsRoute | null {
  const settingsRoutes =
    parentState?.routes.find(route => route.name === NavigatorName.Settings)?.state?.routes ?? [];
  for (let index = settingsRoutes.length - 1; index >= 0; index--) {
    const route = settingsRoutes.at(index);
    const generalRoute = route && toGeneralRoute(route);
    if (generalRoute) return generalRoute;
  }
  return null;
}

/**
 * The General screen to go back to from Ledger Sync: the one already in the Settings stack,
 * otherwise the one of the Settings in use. `pop` goes back to it instead of stacking another one.
 * Each call gives a new object, as React Navigation skips params it already consumed.
 */
export function useGeneralSettingsRoute(): (parentState?: NavigatorState) => GeneralSettingsRoute {
  const isSettingsHomeEnabled = useIsSettingsHomeEnabled();
  return useCallback(
    (parentState?: NavigatorState) =>
      findGeneralRouteInStack(parentState) ??
      (isSettingsHomeEnabled ? createNewGeneralRoute() : createLegacyGeneralRoute()),
    [isSettingsHomeEnabled],
  );
}
