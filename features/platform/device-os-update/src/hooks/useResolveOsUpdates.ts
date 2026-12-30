import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import type { DeviceManagementKit, DeviceModelId } from "@ledgerhq/device-management-kit";
import { setHasBackup, setOsUpdates, type OsUpdate } from "@domain/entity-device-os-update";
import type { DeviceBackupStorage } from "../types/DeviceBackupStorage";
import { executeResolveOsUpdatePath } from "../use-cases/ResolveOsUpdatesUseCase/executeResolveOsUpdatePath";
import { ResolveOsUpdatesUseCase } from "../use-cases/ResolveOsUpdatesUseCase/ResolveOsUpdatesUseCase";

export type UseResolveOsUpdatesParams = Readonly<{
  enabled: boolean;
  /** The device is connected and its info is known: the OS update path can be resolved. */
  ready: boolean;
  dmk: DeviceManagementKit | null | undefined;
  backupStorage: DeviceBackupStorage;
  device: Readonly<{ modelId: DeviceModelId; wired: boolean }> | undefined;
  deviceInfo: Readonly<{ version: string; isBootloader: boolean }> | null | undefined;
}>;

type ResolvePath = (
  signal: AbortSignal,
  onUnlockRequiredChange: (required: boolean) => void,
) => Promise<OsUpdate[]>;

type Resolution = Readonly<{ osUpdates: OsUpdate[] | null; unlockRequired: boolean }>;
const pending: Resolution = { osUpdates: null, unlockRequired: false };

function useOsUpdateResolution(enabled: boolean, resolve: ResolvePath): Resolution {
  const request = useMemo(() => (enabled ? { resolve } : null), [enabled, resolve]);
  const [result, setResult] = useState<{ request: typeof request; resolution: Resolution }>();

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const { signal } = controller;
    const publish = (resolution: Resolution) => {
      if (!signal.aborted) setResult({ request, resolution });
    };
    const onUnlockRequiredChange = (unlockRequired: boolean) =>
      publish({ osUpdates: null, unlockRequired });
    const finish = (osUpdates: OsUpdate[]) => publish({ osUpdates, unlockRequired: false });
    void request.resolve(signal, onUnlockRequiredChange).then(finish, () => finish([]));
    return () => controller.abort();
  }, [request]);

  return result?.request === request ? result.resolution : pending;
}

export function useResolveOsUpdatesForSession({
  enabled,
  dmk,
  sessionId,
  unlockTimeout,
}: Pick<UseResolveOsUpdatesParams, "enabled" | "dmk"> & {
  sessionId: string | null;
  unlockTimeout: number;
}): Resolution {
  const resolve = useCallback<ResolvePath>(
    async (signal, onUnlockRequiredChange) => {
      if (!dmk || !sessionId) return [];
      return executeResolveOsUpdatePath({
        dmk,
        sessionId,
        signal,
        unlockTimeout,
        onUnlockRequiredChange,
      });
    },
    [dmk, sessionId, unlockTimeout],
  );
  return useOsUpdateResolution(enabled, resolve);
}

export function useResolveOsUpdates({
  enabled,
  ready,
  dmk,
  backupStorage,
  device,
  deviceInfo,
}: UseResolveOsUpdatesParams): boolean {
  const dispatch = useDispatch();

  const modelId = device?.modelId;
  const wired = device?.wired;
  const osVersion = deviceInfo?.version;
  const isBootloader = deviceInfo?.isBootloader;
  const shouldResolve = enabled && ready;

  const resolve = useCallback<ResolvePath>(
    async signal => {
      const { osUpdates, hasBackup } =
        dmk && modelId !== undefined && wired !== undefined && osVersion !== undefined
          ? await new ResolveOsUpdatesUseCase().execute({
              dmk,
              backupStorage,
              modelId,
              wired,
              osVersion,
              isBootloader: isBootloader ?? false,
            })
          : { osUpdates: [], hasBackup: false };
      if (!signal.aborted) {
        dispatch(setOsUpdates(osUpdates));
        dispatch(setHasBackup(hasBackup));
      }
      return osUpdates;
    },
    [dmk, backupStorage, dispatch, modelId, wired, osVersion, isBootloader],
  );
  const { osUpdates } = useOsUpdateResolution(shouldResolve, resolve);
  return shouldResolve && osUpdates === null;
}
