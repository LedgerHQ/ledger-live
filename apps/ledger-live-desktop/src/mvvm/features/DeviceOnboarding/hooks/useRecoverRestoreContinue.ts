import { useCallback } from "react";
import { useNavigate } from "react-router";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useRecoverRestorePath } from "./useRecoverRestorePath";
import { useRecoverRestoreOnboarding } from "~/renderer/hooks/useRecoverRestoreOnboarding";

/** The Recover Live App replaces the funnel and takes the device: nothing waits for a return. */
export function useRecoverRestoreContinue(device: Device | null) {
  const navigate = useNavigate();
  const restorePath = useRecoverRestorePath();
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
