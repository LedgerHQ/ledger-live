import React, { useCallback, useMemo } from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import {
  SettingsDebug,
  type SettingsDebugPort,
  type SettingsDebugUpdate,
} from "@features/flow-settings-debug";
import useEnv from "@features/platform-env";
import { TrackScreen } from "@shared/analytics-react";
import { setEnv } from "@shared/env";
import { useSelector } from "LLD/hooks/redux";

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
  return (
    <>
      <TrackScreen category="Settings" name="Debug" />
      <SettingsDebug port={port} testID="settings-debug" />
    </>
  );
}
