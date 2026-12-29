import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useStore } from "react-redux";
import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { clearOsUpdates, selectOsUpdates, setHasBackup } from "@domain/entity-device-os-update";
import { findLastConnectedDevice } from "@features/platform-device-kit";
import { useOsUpdatePorts } from "../../hooks/OsUpdatePortsProvider";
import { OsUpdateFlowMode } from "../../types/OsUpdateFlowMode";
import type { OsUpdateDevice } from "../../types/OsUpdateDevice";
import type { OsUpdateOnboarding } from "../../types/OsUpdateOnboarding";
import { OS_RELEASE_NOTES_URLS } from "../../utils/urls";

export type OsUpdateFlowProps = Readonly<{
  device: OsUpdateDevice;
  mode?: OsUpdateFlowMode;
  onboarding?: OsUpdateOnboarding;
  isCurrentPath?: () => boolean;
  onCompleted?: () => void;
  /** Leaves the flow from its What's new screen, before it starts. */
  onClose: () => void;
  /**
   * Leaves the flow once it stopped, to reconnect the device from My Ledger. The device is
   * `undefined` after a bootloader repair: it has to be picked again.
   */
  onReconnect: (device: OsUpdateDevice | undefined) => void;
}>;

function getOnboardingSession(dmk: DeviceManagementKit, sessionId: string) {
  try {
    const connectedDevice = dmk.getConnectedDevice({ sessionId });
    return connectedDevice.sessionId === sessionId ? connectedDevice : undefined;
  } catch {
    return undefined;
  }
}

export function useOsUpdateFlowViewModel({
  device,
  mode,
  onboarding,
  isCurrentPath,
  onCompleted: notifyCompleted,
  onClose,
  onReconnect,
}: OsUpdateFlowProps) {
  const isDeviceRecovery =
    mode === OsUpdateFlowMode.BOOTLOADER_REPAIR || mode === OsUpdateFlowMode.OSU_RESUME;
  // Both modes run the orchestrator without a resolved OS update, as soon as the screen opens.
  const hasNoResolvedUpdate = mode !== undefined;
  const dispatch = useDispatch();
  const { dmk, backupStorage, getDeviceModel, getLastSeenOsVersion, keepScreenAwake, openUrl } =
    useOsUpdatePorts();

  const store = useStore<Parameters<typeof selectOsUpdates>[0]>();
  const [osUpdates] = useState(() =>
    hasNoResolvedUpdate || isCurrentPath?.() === false ? [] : selectOsUpdates(store.getState()),
  );
  const sessionId = onboarding?.sessionId;
  const connectedDevice = useMemo(
    () =>
      sessionId === undefined
        ? findLastConnectedDevice(dmk, { wired: device.wired })
        : getOnboardingSession(dmk, sessionId),
    [dmk, device.wired, sessionId],
  );
  const { modelId } = device;

  const [isStarted, setIsStarted] = useState(hasNoResolvedUpdate);
  useEffect(() => (isStarted ? keepScreenAwake() : undefined), [isStarted, keepScreenAwake]);

  const latestOsUpdate = osUpdates.at(-1);
  const canRun = Boolean(connectedDevice && (latestOsUpdate || hasNoResolvedUpdate));

  const reconnectToMyLedger = useCallback(
    () => onReconnect(isDeviceRecovery ? undefined : device),
    [onReconnect, device, isDeviceRecovery],
  );

  useEffect(() => {
    if (!canRun) reconnectToMyLedger();
  }, [canRun, reconnectToMyLedger]);

  const onCompleted = useCallback(() => {
    if (!onboarding || selectOsUpdates(store.getState()) === osUpdates) {
      dispatch(setHasBackup(false));
      dispatch(clearOsUpdates());
    }
    notifyCompleted?.();
  }, [dispatch, onboarding, store, osUpdates, notifyCompleted]);

  const onConfirmStart = useCallback(() => {
    if (sessionId !== undefined && !getOnboardingSession(dmk, sessionId)) {
      reconnectToMyLedger();
      return;
    }
    setIsStarted(true);
  }, [dmk, sessionId, reconnectToMyLedger]);

  const onOpenReleaseNotes = useCallback(
    () => openUrl(OS_RELEASE_NOTES_URLS[modelId]),
    [openUrl, modelId],
  );

  const whatsNew = useMemo(
    () =>
      latestOsUpdate
        ? {
            name: latestOsUpdate.finalFirmware.name,
            version: latestOsUpdate.finalFirmware.version,
            notes: latestOsUpdate.osuFirmware.notes,
          }
        : null,
    [latestOsUpdate],
  );

  const orchestratorRun = useMemo(
    () =>
      isStarted && connectedDevice
        ? {
            dmk,
            connectedDevice,
            osUpdates,
            backupStorage,
            onStop: reconnectToMyLedger,
            onCompleted,
          }
        : null,
    [isStarted, dmk, connectedDevice, osUpdates, backupStorage, reconnectToMyLedger, onCompleted],
  );

  const analytics = useMemo(
    () =>
      connectedDevice
        ? {
            analyticsModelId: getDeviceModel(modelId).analyticsModelId,
            wired: device.wired,
            mode,
            onboardingPhase: onboarding?.phase,
            updateCount: isDeviceRecovery ? undefined : osUpdates.length,
            osVersionFrom: onboarding ? onboarding.osVersionFrom : getLastSeenOsVersion(modelId),
            osVersionTo: latestOsUpdate?.finalFirmware.version,
            isStarted,
          }
        : null,
    [
      connectedDevice,
      getDeviceModel,
      getLastSeenOsVersion,
      modelId,
      device.wired,
      mode,
      onboarding,
      isDeviceRecovery,
      osUpdates,
      latestOsUpdate,
      isStarted,
    ],
  );

  return { whatsNew, orchestratorRun, onConfirmStart, onOpenReleaseNotes, onClose, analytics };
}

export type OsUpdateFlowViewProps = ReturnType<typeof useOsUpdateFlowViewModel>;
