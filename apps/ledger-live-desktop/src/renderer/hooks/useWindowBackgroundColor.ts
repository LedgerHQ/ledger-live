import { useEffect } from "react";
import { type ColorScheme, getWindowBackgroundColor } from "~/config/windowBackground";
import { system } from "~/renderer/bridge";

export const useWindowBackgroundColor = (colorScheme: ColorScheme) => {
  useEffect(() => {
    system.setWindowBackgroundColor(getWindowBackgroundColor(colorScheme));
  }, [colorScheme]);
};
