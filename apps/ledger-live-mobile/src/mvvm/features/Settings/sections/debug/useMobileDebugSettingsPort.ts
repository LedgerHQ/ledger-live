import { useCallback, useMemo } from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import type { SettingsDebugPort, SettingsDebugUpdate } from "@features/flow-settings-debug";
import useEnv from "@features/platform-env";
import { setEnv } from "@shared/env";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-mobile";
import { useDispatch, useSelector } from "~/context/hooks";
import { setHideExperimentalHeader } from "~/actions/settings";
import { hideExperimentalHeaderSelector } from "~/reducers/settings";
import { useMobileRecoverDeeplinks } from "./useMobileRecoverDeeplinks";
import { useOnboardingStateActions } from "./useOnboardingStateActions";
import { useMobileDebugResetActions } from "./useMobileDebugResetActions";

export function useMobileDebugSettingsPort(): SettingsDebugPort {
  const actions = useMobileDebugResetActions();
  const dispatch = useDispatch();
  const userId = useSelector(userIdSelector);
  const analyticsConsole = useEnv("ANALYTICS_CONSOLE");
  const themeToggle = useEnv("DEBUG_THEME");
  const jsThreadMonitor = useEnv("JS_THREAD_MONITOR");
  const forceProvider = useEnv("FORCE_PROVIDER");
  const eip1559MinimumFeesGate = useEnv("EIP1559_MINIMUM_FEES_GATE");
  const eip1559PriorityFeeLowerGate = useEnv("EIP1559_PRIORITY_FEE_LOWER_GATE");
  const eip1559BaseFeeMultiplier = useEnv("EIP1559_BASE_FEE_MULTIPLIER");
  const networkLogs = useEnv("ENABLE_NETWORK_LOGS");
  const hideExperimentalHeader = useSelector(hideExperimentalHeaderSelector);
  const dmk = useDeviceManagementKit();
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
      hideExperimentalHeader,
      forceProvider,
      eip1559MinimumFeesGate,
      eip1559PriorityFeeLowerGate,
      eip1559BaseFeeMultiplier,
      networkLogs,
    }),
    [
      userId,
      analyticsConsole,
      themeToggle,
      recoverDeeplinks,
      jsThreadMonitor,
      hideExperimentalHeader,
      forceProvider,
      eip1559MinimumFeesGate,
      eip1559PriorityFeeLowerGate,
      eip1559BaseFeeMultiplier,
      networkLogs,
    ],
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
        case "hideExperimentalHeader":
          dispatch(setHideExperimentalHeader(update.value));
          return;
        case "forceProvider":
          dmk?.setProvider(update.value);
          setEnv("FORCE_PROVIDER", update.value);
          return;
        case "eip1559MinimumFeesGate":
          setEnv("EIP1559_MINIMUM_FEES_GATE", update.value);
          return;
        case "eip1559PriorityFeeLowerGate":
          setEnv("EIP1559_PRIORITY_FEE_LOWER_GATE", update.value);
          return;
        case "eip1559BaseFeeMultiplier":
          setEnv("EIP1559_BASE_FEE_MULTIPLIER", update.value);
          return;
        case "networkLogs":
          setEnv("ENABLE_NETWORK_LOGS", update.value);
          return;
      }
    },
    [setProdDeeplinks, dmk, dispatch],
  );
  return useMemo(
    () => ({ values, setValue, ...actions, resetOnboardingState, skipOnboarding }),
    [values, setValue, actions, resetOnboardingState, skipOnboarding],
  );
}
