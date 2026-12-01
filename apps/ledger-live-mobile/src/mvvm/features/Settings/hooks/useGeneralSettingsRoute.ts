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
    ? createLegacyGeneralRoute()
    : createNewGeneralRoute();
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
