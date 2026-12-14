import { useFeature } from "@features/platform-feature-flags";

export function useRecoverRestoreAvailable(): boolean {
  return useFeature("deviceOnboarding")?.params?.recover ?? true;
}
