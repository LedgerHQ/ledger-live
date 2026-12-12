import { Platform } from "react-native";
import { NavigationBar } from "expo-navigation-bar";

export type NavigationBarTheme = {
  isDark: boolean;
};

/** Android only: style "light" = light buttons, for a dark theme. */
export function applyNavigationBarTheme({ isDark }: NavigationBarTheme): void {
  if (Platform.OS !== "android") return;

  NavigationBar.setStyle(isDark ? "light" : "dark");
}
