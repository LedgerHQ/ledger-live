import { useEffect } from "react";
import type { Route } from "@react-navigation/native";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { replacesExecutorScreen } from "./getAddAccountsScreenOptions";

type Navigation = {
  addListener: (event: "transitionEnd", listener: () => void) => () => void;
  setOptions: (options: NativeStackNavigationOptions) => void;
};

/** The route appears without animation after the executor; this gives closing it one back. */
export function useAnimateExitAfterExecutor(
  navigation: Navigation,
  route: Route<string, object | undefined>,
) {
  const replacedExecutor = replacesExecutorScreen(route);

  useEffect(() => {
    if (!replacedExecutor) return;
    return navigation.addListener("transitionEnd", () =>
      navigation.setOptions({ animation: "default" }),
    );
  }, [navigation, replacedExecutor]);
}
