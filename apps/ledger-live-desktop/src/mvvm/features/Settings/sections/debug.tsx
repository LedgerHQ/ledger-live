import React, { useCallback, useMemo } from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import {
  SettingsDebug,
  type SettingsDebugPort,
  type SettingsDebugUpdate,
} from "@features/flow-settings-debug";
import { AppJsonImporter } from "@features/flow-settings-debug/web";
import useEnv from "@features/platform-env";
import { TrackScreen } from "@shared/analytics-react";
import { setEnv } from "@shared/env";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { importAppJsonFile } from "~/renderer/screens/settings/sections/Developer/AppJsonImporter/importAppJsonFile";

/** The Debug section's port on desktop: the user id from the store, and the two debug env toggles. */
function useDesktopDebugPort(): SettingsDebugPort {
  const userId = useSelector(userIdSelector);
  const analyticsConsole = useEnv("ANALYTICS_CONSOLE");
  const themeToggle = useEnv("DEBUG_THEME");
  const values = useMemo(
    () => ({ userId, analyticsConsole, themeToggle }),
    [userId, analyticsConsole, themeToggle],
  );
  const setValue = useCallback((update: SettingsDebugUpdate) => {
    switch (update.key) {
      case "analyticsConsole":
        setEnv("ANALYTICS_CONSOLE", update.value);
        return;
      case "themeToggle":
        setEnv("DEBUG_THEME", update.value);
        return;
    }
  }, []);
  return useMemo(() => ({ values, setValue }), [values, setValue]);
}

/** The Debug section of the new Settings on desktop, shown in developer mode behind newSettings. */
export function DesktopDebugSection() {
  const port = useDesktopDebugPort();
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const importAppJson = useCallback(
    (content: string) => importAppJsonFile(content, dispatch, t),
    [dispatch, t],
  );
  return (
    <>
      <TrackScreen category="Settings" name="Debug" />
      <SettingsDebug port={port} testID="settings-debug" />
      <AppJsonImporter importAppJson={importAppJson} testID="settings-debug-app-json" />
    </>
  );
}
