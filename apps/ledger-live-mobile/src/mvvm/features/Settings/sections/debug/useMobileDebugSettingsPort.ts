import { useCallback, useMemo } from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import type { SettingsDebugPort, SettingsDebugUpdate } from "@features/flow-settings-debug";
import useEnv from "@features/platform-env";
import { setEnv } from "@shared/env";
import { useSelector } from "~/context/hooks";
import { useMobileRecoverDeeplinks } from "./useMobileRecoverDeeplinks";
import { useOnboardingStateActions } from "./useOnboardingStateActions";
import { useMobileDebugResetActions } from "./useMobileDebugResetActions";

export function useMobileDebugSettingsPort(): SettingsDebugPort {
  const actions = useMobileDebugResetActions();
  const userId = useSelector(userIdSelector);
  const analyticsConsole = useEnv("ANALYTICS_CONSOLE");
  const themeToggle = useEnv("DEBUG_THEME");
  const jsThreadMonitor = useEnv("JS_THREAD_MONITOR");
  const { recoverDeeplinks, setProdDeeplinks } = useMobileRecoverDeeplinks();
  const { resetOnboardingState, skipOnboarding } = useOnboardingStateActions();
  const values = useMemo<SettingsDebugPort["values"]>(
    () => ({
      userId,
      jsEngine: global.HermesInternal ? "Hermes" : "Jsc",
      analyticsConsole,
      themeToggle,
      recoverDeeplinks,
      jsThreadMonitor,
    }),
    [userId, analyticsConsole, themeToggle, recoverDeeplinks, jsThreadMonitor],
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
        case "jsThreadMonitor":
          setEnv("JS_THREAD_MONITOR", update.value);
          return;
      }
    },
    [setProdDeeplinks],
  );
  return useMemo(
    () => ({ values, setValue, ...actions, resetOnboardingState, skipOnboarding }),
    [values, setValue, actions, resetOnboardingState, skipOnboarding],
  );
}
