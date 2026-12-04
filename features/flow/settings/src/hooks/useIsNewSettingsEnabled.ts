import { useFeature } from "@features/platform-feature-flags";

/** Whether the new Settings (`newSettings`) replace the legacy ones. */
export function useIsNewSettingsEnabled(): boolean {
  return useFeature("newSettings")?.enabled ?? false;
}
