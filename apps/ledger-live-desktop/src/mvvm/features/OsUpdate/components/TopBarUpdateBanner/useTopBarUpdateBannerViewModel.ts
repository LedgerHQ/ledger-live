import { useFeature } from "@features/platform-feature-flags";

export function useTopBarUpdateBannerViewModel() {
  return { isOsUpdatesEnabled: useFeature("ldmkOsUpdates")?.enabled ?? false };
}
