import { useCallback } from "react";
import { useNavigate } from "react-router";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useCustomPath } from "@ledgerhq/live-common/hooks/recoverFeatureFlag";
import { useFeature } from "@features/platform-feature-flags";
import { useRecoverRestoreOnboarding } from "~/renderer/hooks/useRecoverRestoreOnboarding";

/** The Recover Live App replaces the funnel and takes the device: nothing waits for a return. */
export function useRecoverRestoreContinue(device: Device | null) {
  const navigate = useNavigate();
  const recoverFeature = useFeature("protectServicesDesktop");
  const restorePath = useCustomPath(recoverFeature, "restore", "lld-restore-with-recover");
  const { confirmRecoverOnboardingStatus } = useRecoverRestoreOnboarding();

  return useCallback(() => {
    if (!restorePath) return;
    const [pathname, search] = restorePath.split("?");
    confirmRecoverOnboardingStatus();
    navigate(
      { pathname, search: search ? `?${search}` : undefined },
      { state: { deviceId: device?.deviceId } },
    );
  }, [confirmRecoverOnboardingStatus, device?.deviceId, navigate, restorePath]);
}
