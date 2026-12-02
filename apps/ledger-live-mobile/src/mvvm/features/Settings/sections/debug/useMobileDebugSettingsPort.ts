import { useCallback, useMemo } from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import type { SettingsDebugPort, SettingsDebugUpdate } from "@features/flow-settings-debug";
import useEnv from "@features/platform-env";
import { setEnv } from "@shared/env";
import { useSelector } from "~/context/hooks";
import { useMobileRecoverDeeplinks } from "./useMobileRecoverDeeplinks";

export function useMobileDebugSettingsPort(): SettingsDebugPort {
  const userId = useSelector(userIdSelector);
  const analyticsConsole = useEnv("ANALYTICS_CONSOLE");
  const themeToggle = useEnv("DEBUG_THEME");
  const { recoverDeeplinks, setProdDeeplinks } = useMobileRecoverDeeplinks();
  const values = useMemo<SettingsDebugPort["values"]>(
    () => ({
      userId,
      jsEngine: global.HermesInternal ? "Hermes" : "Jsc",
      analyticsConsole,
      themeToggle,
      recoverDeeplinks,
    }),
    [userId, analyticsConsole, themeToggle, recoverDeeplinks],
  );
  const setValue = useCallback(
    (update: SettingsDebugUpdate) => {
      switch (update.key) {
        case "analyticsConsole":
          setEnv("ANALYTICS_CONSOLE", update.value);
          return;
        case "themeToggle":
          setEnv("DEBUG_THEME", update.value);
          return;
        case "recoverDeeplinks":
          setProdDeeplinks(update.value);
          return;
      }
    },
    [setProdDeeplinks],
  );
  return useMemo(() => ({ values, setValue }), [values, setValue]);
}
