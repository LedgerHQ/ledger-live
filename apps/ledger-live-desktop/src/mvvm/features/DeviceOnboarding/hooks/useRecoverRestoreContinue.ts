import { useCallback } from "react";
import { useLocation, useNavigate, type Location } from "react-router";
import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { useRecoverRestorePath } from "./useRecoverRestorePath";
import type { RecoverState } from "~/renderer/screens/recover/Player";

/** The Recover Live App replaces the funnel and takes the device: nothing waits for a return. */
export function useRecoverRestoreContinue(context: DeviceOnboardingContext | null): () => void {
  const navigate = useNavigate();
  const location: Location<Record<string, unknown> | null> = useLocation();
  const restorePath = useRecoverRestorePath();
  const { dmk, sessionId, deviceModelId } = context ?? {};

  return useCallback(() => {
    if (!restorePath || !dmk || !sessionId) return;
    const connected = dmk.listConnectedDevices().find(device => device.sessionId === sessionId);
    if (!connected?.id || connected.modelId !== deviceModelId) return;
    const deviceId = connected.id;
    const restoreDeviceModelId = dmkToLedgerDeviceIdMap[connected.modelId];
    if (!restoreDeviceModelId) return;
    navigate(location, {
      replace: true,
      state: { ...location.state, fromRecover: true, deviceId },
    });
    navigate(restorePath, { state: { deviceId, restoreDeviceModelId } satisfies RecoverState });
  }, [deviceModelId, dmk, location, navigate, restorePath, sessionId]);
}
