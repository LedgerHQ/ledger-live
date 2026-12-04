import type { AppLockFlow } from "./Security.types";
import { useSecuritySettingsPort } from "./useSecuritySettingsPort";

/** Every password flow is the app's: each press asks the app to start it. */
export function useAppLockFlow(): AppLockFlow {
  const { requestAppLock } = useSecuritySettingsPort();
  return { requestAppLock };
}
