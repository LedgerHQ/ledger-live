import { useFeature } from "@features/platform-feature-flags";
import { useRecoverRestorePath } from "./useRecoverRestorePath";

/** The restore needs the Recover service: without its restore page, Continue would do nothing. */
export function useRecoverRestoreAvailable(): boolean {
  const recoverInOnboarding = useFeature("deviceOnboarding")?.params?.recover ?? true;
  const restorePath = useRecoverRestorePath();
  return recoverInOnboarding && restorePath !== undefined;
}
