import React, { useCallback } from "react";
import { IconButton } from "@ledgerhq/lumen-ui-rnative";
import { Moon, Sun } from "@ledgerhq/lumen-ui-rnative/symbols";
import { FloatingButton } from "@shared/ui-floating-button";
import { useDispatch } from "~/context/hooks";
import useEnv from "@features/platform-env";
import { setEnv } from "@shared/env";
import { setTheme } from "~/actions/settings";
import { useSettings } from "~/hooks";

const DebugTheme = () => {
  const { theme } = useSettings();
  const isDark = theme === "dark";
  const render = useEnv("DEBUG_THEME");
  const dispatch = useDispatch();

  const toggleTheme = useCallback(() => {
    dispatch(setTheme(isDark ? "light" : "dark"));
  }, [isDark, dispatch]);

  const toggleDebugThemeVisibility = useCallback(() => {
    setEnv("DEBUG_THEME", !render);
  }, [render]);

  return render ? (
    <FloatingButton>
      <IconButton
        appearance="base"
        size="sm"
        icon={isDark ? Moon : Sun}
        accessibilityLabel={isDark ? "Dark theme" : "Light theme"}
        onPress={toggleTheme}
        onLongPress={toggleDebugThemeVisibility}
      />
    </FloatingButton>
  ) : null;
};

export default DebugTheme;
