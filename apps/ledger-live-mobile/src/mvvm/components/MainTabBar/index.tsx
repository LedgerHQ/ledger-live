import React from "react";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useKeyboardVisible } from "~/logic/keyboardVisible";
import { useMainTabBarViewModel } from "./useMainTabBarViewModel";
import { MainTabBarView } from "./MainTabBarView";
import type { MainTabBarProps } from "./types";

export function MainTabBar({
  state,
  navigation,
  hideTabBar = false,
}: MainTabBarProps): React.JSX.Element {
  const { bottom } = useSafeAreaInsets();
  const { keyboardHeight } = useKeyboardVisible();
  const viewModel = useMainTabBarViewModel({ state, navigation, hideTabBar });

  const keyboardOverlapsEdgeToEdgeTabBar = Platform.OS === "android";
  const bottomOffset = keyboardOverlapsEdgeToEdgeTabBar ? keyboardHeight : 0;

  return (
    <MainTabBarView
      {...viewModel}
      hideTabBar={hideTabBar}
      bottomInset={bottom}
      bottomOffset={bottomOffset}
    />
  );
}
