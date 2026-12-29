import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_UNLOCK_TIMEOUT_MS,
  type DeviceManagementKit,
} from "@ledgerhq/device-management-kit";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-mobile";
import type { OsUpdate } from "@domain/entity-device-os-update";
import type { LatestFirmware } from "@features/platform-device-onboarding";
import { executeResolveOsUpdatePath } from "@features/platform-device-os-update";

export type UpdatePath = { sessionId: string; osUpdates: OsUpdate[] };
type PathRequest = { dmk: DeviceManagementKit | null; sessionId: string | null };
type PathState = {
  path: LatestFirmware<UpdatePath>;
  unlockRequired: boolean;
};
const pending: PathState = { path: { status: "pending" }, unlockRequired: false };
const unavailable = { status: "unavailable" } as const;

async function resolvePath(
  { dmk, sessionId }: PathRequest,
  signal: AbortSignal,
  onUnlockRequiredChange: (required: boolean) => void,
): Promise<LatestFirmware<UpdatePath>> {
  if (!sessionId || !dmk) return unavailable;
  try {
    const osUpdates = await executeResolveOsUpdatePath({
      dmk,
      sessionId,
      signal,
      onUnlockRequiredChange,
      unlockTimeout: DEFAULT_UNLOCK_TIMEOUT_MS,
    });
    return osUpdates.length
      ? { status: "available", update: { sessionId, osUpdates } }
      : unavailable;
  } catch {
    return unavailable;
  }
}

export function useOnboardingOsUpdatePath(delegated: boolean, sessionId: string | null): PathState {
  const dmk = useDeviceManagementKit();
  const request = useMemo(
    () => (delegated ? { dmk, sessionId } : null),
    [delegated, dmk, sessionId],
  );
  const [result, setResult] = useState<PathState & { request: PathRequest }>();

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const { signal } = controller;
    void resolvePath(request, signal, unlockRequired => {
      if (!signal.aborted) setResult({ request, path: pending.path, unlockRequired });
    }).then(path => {
      if (!signal.aborted) setResult({ request, path, unlockRequired: false });
    });
    return () => controller.abort();
  }, [request]);

  return result?.request === request ? result : pending;
}
