import React from "react";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { setTheme } from "~/renderer/actions/settings";
import { themeSelector } from "~/renderer/actions/general";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { Moon, Sun } from "@ledgerhq/lumen-ui-react/symbols";
import { FloatingButton } from "@shared/ui-floating-button";

const STORAGE_KEY = "theme-console-position";

const ThemeConsole = () => {
  const dispatch = useDispatch();
  const currentTheme = useSelector(themeSelector);

  const handleChangeTheme = (theme: string) => {
    dispatch(setTheme(theme));
  };

  return (
    <FloatingButton storageKey={STORAGE_KEY}>
      <IconButton
        aria-label={currentTheme === "light" ? "Light theme" : "Dark theme"}
        icon={currentTheme === "light" ? Sun : Moon}
        onClick={() => handleChangeTheme(currentTheme === "light" ? "dark" : "light")}
        size="md"
        appearance="base"
        tooltip
      />
    </FloatingButton>
  );
};

export default ThemeConsole;
