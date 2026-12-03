import React, { memo } from "react";
import { StatusBar, Platform } from "react-native";
import { useTheme } from "@react-navigation/native";
import { useIsSplashScreenHidden } from "LLM/features/LaunchScreen/splashScreenVisibility";

type Props = Readonly<{
  animated?: boolean;
  barStyle?: "default" | "light-content" | "dark-content";
}>;

function StyledStatusBar({ animated = true, barStyle = "dark-content" }: Props) {
  const { dark } = useTheme();
  const splashScreenHidden = useIsSplashScreenHidden();
  const isHiddenUntilSplashScreenGoes = Platform.OS === "android" && !splashScreenHidden;
  const statusBarStyle = dark ? "light-content" : barStyle;
  return (
    <StatusBar
      hidden={isHiddenUntilSplashScreenGoes}
      animated={animated}
      barStyle={statusBarStyle}
    />
  );
}

export default memo<Props>(StyledStatusBar);
