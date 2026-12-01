import { useIsDeveloperToolsUnlocked } from "@features/flow-settings";

/** Whether the Developer and Debug tabs show: after 5 taps on the version, and always in dev builds. */
export function useDeveloperToolsUnlocked(): boolean {
  const isUnlockedThisSession = useIsDeveloperToolsUnlocked();
  return isUnlockedThisSession || __DEV__;
}
