import { useSyncExternalStore } from "react";
import {
  isDeveloperToolsUnlocked,
  subscribeToDeveloperToolsAccess,
} from "../state/developerToolsAccess";

export function useIsDeveloperToolsUnlocked(): boolean {
  return useSyncExternalStore(
    subscribeToDeveloperToolsAccess,
    isDeveloperToolsUnlocked,
    isDeveloperToolsUnlocked,
  );
}
