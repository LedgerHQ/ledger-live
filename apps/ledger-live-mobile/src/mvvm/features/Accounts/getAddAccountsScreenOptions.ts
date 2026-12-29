import type { Route } from "@react-navigation/native";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { ScreenName } from "~/const";
import { NEW_ADD_ACCOUNT_FLOW, addAccountFlowOf } from "~/analytics/addAccountFlow";

const SHOWS_PREVIOUS_SCREEN_OPTIONS: NativeStackNavigationOptions = {
  presentation: "transparentModal",
  animation: "fade",
  gestureEnabled: false,
  contentStyle: { backgroundColor: "transparent" },
};

// A presentation change mid-flow remounts the navigator.
function openedOnScreen(route: Route<string, object | undefined>): unknown {
  return route.params && "screen" in route.params ? route.params.screen : undefined;
}

export function replacesExecutorScreen(route: Route<string, object | undefined>): boolean {
  if (openedOnScreen(route) === ScreenName.AddAccountOnExecutor) return false;
  const screenParams = route.params && "params" in route.params ? route.params.params : undefined;
  if (typeof screenParams !== "object" || screenParams === null) return false;
  return addAccountFlowOf(screenParams) === NEW_ADD_ACCOUNT_FLOW;
}

export function getAddAccountsScreenOptions(
  route: Route<string, object | undefined>,
): NativeStackNavigationOptions {
  const opensOnExecutor = openedOnScreen(route) === ScreenName.AddAccountOnExecutor;
  return {
    headerShown: false,
    ...(opensOnExecutor ? SHOWS_PREVIOUS_SCREEN_OPTIONS : {}),
    // Animating in would uncover the screen behind the flow for a few frames.
    ...(replacesExecutorScreen(route) ? { animation: "none" } : {}),
  };
}
