import { useCustomPath } from "@ledgerhq/live-common/hooks/recoverFeatureFlag";
import { useFeature } from "@features/platform-feature-flags";

export function useRecoverRestorePath(): string | undefined {
  const recoverFeature = useFeature("protectServicesDesktop");
  return useCustomPath(recoverFeature, "restore", "lld-restore-with-recover");
}
