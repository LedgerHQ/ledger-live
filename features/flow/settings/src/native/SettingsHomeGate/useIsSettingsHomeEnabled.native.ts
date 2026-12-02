import { useIsNewSettingsEnabled } from "../../hooks/useIsNewSettingsEnabled";

/** Whether the new mobile Settings home replaces the legacy one (`newSettings`). */
export function useIsSettingsHomeEnabled(): boolean {
  return useIsNewSettingsEnabled();
}
