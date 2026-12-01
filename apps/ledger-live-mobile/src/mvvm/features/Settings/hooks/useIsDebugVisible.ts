import Config from "react-native-config";
import { useSelector } from "~/context/hooks";
import { isDebugMenuVisible } from "~/reducers/appstate";

/** Debug is visible in dev builds, or once unlocked. */
export function useIsDebugVisible(): boolean {
  const isDebugUnlocked = useSelector(isDebugMenuVisible);
  return __DEV__ || isDebugUnlocked || Boolean(Config.FORCE_DEBUG_VISIBLE);
}
