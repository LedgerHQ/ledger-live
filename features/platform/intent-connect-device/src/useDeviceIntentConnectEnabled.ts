import { useMemo } from "react";
import { useFeature } from "@features/platform-feature-flags";

const ALL_MANIFESTS = "*";

export function useDeviceIntentConnectEnabled(manifestId: string): boolean {
  const flag = useFeature("llmWalletApiDeviceIntentConnect");
  const enabledManifestIds = useMemo(
    () => new Set(flag?.params?.enabledManifestIds ?? []),
    [flag?.params?.enabledManifestIds],
  );

  return (
    Boolean(flag?.enabled) &&
    (enabledManifestIds.has(ALL_MANIFESTS) || enabledManifestIds.has(manifestId))
  );
}
