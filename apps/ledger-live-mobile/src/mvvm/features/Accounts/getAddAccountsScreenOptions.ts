import type { Route } from "@react-navigation/native";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { ScreenName } from "~/const";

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

export function getAddAccountsScreenOptions(
  route: Route<string, object | undefined>,
): NativeStackNavigationOptions {
  const opensOnExecutor = openedOnScreen(route) === ScreenName.AddAccountOnExecutor;
  return {
    headerShown: false,
    ...(opensOnExecutor ? SHOWS_PREVIOUS_SCREEN_OPTIONS : {}),
  };
}
