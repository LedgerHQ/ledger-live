import { useFeature } from "@features/platform-feature-flags";

export function useRecoverInOnboarding(): boolean {
  return useFeature("deviceOnboarding")?.params?.recover ?? true;
}
