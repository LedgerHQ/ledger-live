import Config from "react-native-config";
import { useSelector } from "~/context/hooks";
import { useExperimental } from "~/experimental";
import { isDebugMenuVisible } from "~/reducers/appstate";

/** Debug is visible in dev builds, once unlocked, or while an experimental setting is active. */
export function useIsDebugVisible(): boolean {
  const isDebugUnlocked = useSelector(isDebugMenuVisible);
  const isExperimental = useExperimental();
  return __DEV__ || isDebugUnlocked || isExperimental || Boolean(Config.FORCE_DEBUG_VISIBLE);
}
