import { useCallback } from "react";
import { useLocation, useNavigate, type Location } from "react-router";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useRecoverRestorePath } from "./useRecoverRestorePath";
import { useRecoverRestoreOnboarding } from "~/renderer/hooks/useRecoverRestoreOnboarding";
import type { RecoverState } from "~/renderer/screens/recover/Player";

/** The Recover Live App replaces the funnel and takes the device: nothing waits for a return. */
export function useRecoverRestoreContinue(device: Device | null): () => void {
  const navigate = useNavigate();
  const location: Location<Record<string, unknown> | null> = useLocation();
  const restorePath = useRecoverRestorePath();
  const { confirmRecoverOnboardingStatus } = useRecoverRestoreOnboarding();
  const deviceId = device?.deviceId;
  const restoreDeviceModelId = device?.modelId;

  return useCallback(() => {
    if (!restorePath || !deviceId || !restoreDeviceModelId) return;
    confirmRecoverOnboardingStatus();
    navigate(location, {
      replace: true,
      state: { ...location.state, fromRecover: true, deviceId },
    });
    navigate(restorePath, { state: { deviceId, restoreDeviceModelId } satisfies RecoverState });
  }, [
    confirmRecoverOnboardingStatus,
    deviceId,
    location,
    navigate,
    restoreDeviceModelId,
    restorePath,
  ]);
}
