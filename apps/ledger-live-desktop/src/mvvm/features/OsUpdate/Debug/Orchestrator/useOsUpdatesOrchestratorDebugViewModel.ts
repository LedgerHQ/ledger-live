import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  DeviceStatus,
  GetOsVersionCommand,
  isSuccessCommandResult,
  type ConnectedDevice,
  type DeviceManagementKit,
  type DiscoveredDevice,
} from "@ledgerhq/device-management-kit";
import { useDeviceManagementKit, webHidTransportIdentifier } from "@ledgerhq/live-dmk-desktop";
import { OS_RELEASE_NOTES_URLS } from "@features/flow-device-os-update";
import {
  executeResolveOsUpdatePath,
  type DeviceBackupStorage,
  type OsUpdatesOrchestratorUseCaseInput,
} from "@features/platform-device-os-update";
import { openURL } from "~/renderer/linking";
import { useKeepScreenAwake } from "~/renderer/hooks/useKeepScreenAwake";
import { deviceBackupStorage } from "../../storage/deviceBackupStorage";
import { OS_UPDATES_DEBUG_ROUTES } from "../debugRoutes";
import type {
  DebugDiscoveredDevice,
  OrchestratorRun,
  OrchestratorRunPhase,
  OsUpdatesOrchestratorDebugViewModel,
  WhatsNew,
} from "./types";

type Backup = NonNullable<Awaited<ReturnType<DeviceBackupStorage["getBackup"]>>>;
type OsUpdates = OsUpdatesOrchestratorUseCaseInput["osUpdates"];
type PendingRun = { device: ConnectedDevice; osUpdates: OsUpdates };

const MS_PER_HOUR = 60 * 60 * 1000;
const MINUTES_PER_HOUR = 60;

const VALID_BACKUP_AGE_MS = MS_PER_HOUR;

const EXPIRED_BACKUP_AGE_MS = 25 * MS_PER_HOUR;

function dummyBackup(ageMs: number): Backup {
  return {
    languageId: undefined,
    installedApps: [],
    clsHexImage: undefined,
    createdAt: new Date(Date.now() - ageMs),
  };
}

function formatAge(createdAt: Date): string {
  const hours = (Date.now() - createdAt.getTime()) / MS_PER_HOUR;
  return hours < 1
    ? `${Math.round(hours * MINUTES_PER_HOUR)} min old`
    : `${Math.round(hours)}h old`;
}

function getFirstConnectedDevice(dmk: DeviceManagementKit): ConnectedDevice | null {
  return dmk.listConnectedDevices()[0] ?? null;
}

function formatUnknown(value: unknown): string {
  if (value instanceof Error) {
    return value.message;
  }
  if (typeof value === "string") {
    return value;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function useOsUpdatesOrchestratorDebugViewModel(): OsUpdatesOrchestratorDebugViewModel {
  const navigate = useNavigate();
  const dmk = useDeviceManagementKit();
  const [connectedDevice, setConnectedDevice] = useState<ConnectedDevice | null>(() =>
    getFirstConnectedDevice(dmk),
  );
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [discovered, setDiscovered] = useState<DiscoveredDevice[]>([]);
  const [scanError, setScanError] = useState<string | null>(null);
  const [connectingDeviceId, setConnectingDeviceId] = useState<string | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [backup, setBackup] = useState<Backup | undefined>(undefined);
  const [phase, setPhase] = useState<OrchestratorRunPhase>("idle");
  const [orchestratorRun, setOrchestratorRun] = useState<OrchestratorRun | null>(null);
  const [pendingRun, setPendingRun] = useState<PendingRun | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resolveGenerationRef = useRef(0);

  const storage = useMemo<DeviceBackupStorage>(
    () => ({
      getBackup: deviceModelId => deviceBackupStorage.getBackup(deviceModelId),
      saveBackup: async (deviceModelId, nextBackup) => {
        await deviceBackupStorage.saveBackup(deviceModelId, nextBackup);
        setBackup(nextBackup);
      },
      removeBackup: async deviceModelId => {
        await deviceBackupStorage.removeBackup(deviceModelId);
        setBackup(undefined);
      },
    }),
    [],
  );

  const modelId = connectedDevice?.modelId;
  useEffect(() => {
    if (modelId === undefined) {
      return;
    }
    let isCurrent = true;
    storage
      .getBackup(modelId)
      .then(stored => {
        if (isCurrent) setBackup(stored);
      })
      .catch(() => {
        if (isCurrent) setBackup(undefined);
      });
    return () => {
      isCurrent = false;
    };
  }, [modelId, storage]);

  useEffect(() => {
    const subscription = dmk.listenToConnectedDevice().subscribe({
      next: device => {
        setConnectedDevice(device);
      },
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [dmk]);

  useEffect(() => {
    if (!connectedDevice) {
      return;
    }

    let subscription: { unsubscribe: () => void } | undefined;
    const setDisconnected = () => {
      setDeviceStatus(DeviceStatus.NOT_CONNECTED);
    };

    try {
      subscription = dmk.getDeviceSessionState({ sessionId: connectedDevice.sessionId }).subscribe({
        next: state => {
          setDeviceStatus(state.deviceStatus);
        },
        error: setDisconnected,
        complete: setDisconnected,
      });
    } catch {
      setDisconnected();
    }

    return () => {
      subscription?.unsubscribe();
    };
  }, [connectedDevice, dmk]);

  useEffect(() => {
    if (!isScanning) {
      return;
    }
    const subscription = dmk
      .listenToAvailableDevices({ transport: webHidTransportIdentifier })
      .subscribe({
        next: devices => setDiscovered(devices),
        error: error => {
          setScanError(formatUnknown(error));
          setIsScanning(false);
        },
      });
    return () => {
      subscription.unsubscribe();
    };
  }, [dmk, isScanning]);

  const discoveredDevices = useMemo<DebugDiscoveredDevice[]>(
    () =>
      discovered.map(({ id, name, deviceModel, transport }) => ({
        id,
        name: name || deviceModel.name,
        transport,
      })),
    [discovered],
  );

  const onToggleScan = useCallback(() => {
    setConnectError(null);
    setScanError(null);
    setDiscovered([]);
    setIsScanning(current => !current);
  }, []);

  const onConnectDevice = useCallback(
    (deviceId: string) => {
      const match = discovered.find(device => device.id === deviceId);
      if (!match) {
        return;
      }
      setConnectingDeviceId(deviceId);
      setConnectError(null);
      dmk
        .connect({ device: match, sessionRefresherOptions: { isRefresherDisabled: true } })
        .then(sessionId => {
          setConnectedDevice(dmk.getConnectedDevice({ sessionId }));
          setIsScanning(false);
        })
        .catch(error => {
          setConnectError(formatUnknown(error));
        })
        .finally(() => {
          setConnectingDeviceId(null);
        });
    },
    [discovered, dmk],
  );

  const onDisconnect = useCallback(() => {
    if (!connectedDevice) {
      return;
    }
    const { sessionId } = connectedDevice;
    setConnectError(null);
    dmk
      .disconnect({ sessionId })
      .catch(() => undefined)
      .finally(() => {
        setConnectedDevice(getFirstConnectedDevice(dmk));
      });
  }, [connectedDevice, dmk]);

  const stopRun = useCallback(() => {
    resolveGenerationRef.current += 1;
    setOrchestratorRun(null);
    setPendingRun(null);
  }, []);

  useEffect(() => stopRun, [stopRun]);

  const seedBackup = useCallback(
    (ageMs: number) => {
      if (!connectedDevice) {
        return;
      }
      void storage.saveBackup(connectedDevice.modelId, dummyBackup(ageMs));
    },
    [connectedDevice, storage],
  );

  const onSeedValidBackup = useCallback(() => seedBackup(VALID_BACKUP_AGE_MS), [seedBackup]);

  const onSeedExpiredBackup = useCallback(() => seedBackup(EXPIRED_BACKUP_AGE_MS), [seedBackup]);

  const onRemoveBackup = useCallback(() => {
    if (!connectedDevice) {
      return;
    }
    void storage.removeBackup(connectedDevice.modelId);
  }, [connectedDevice, storage]);

  const startOrchestrator = useCallback(
    (device: ConnectedDevice, resolvedOsUpdates: OsUpdates) => {
      setOrchestratorRun({
        dmk,
        connectedDevice: device,
        osUpdates: resolvedOsUpdates,
        backupStorage: storage,
        onStop: () => {
          setOrchestratorRun(null);
          setPhase("stopped");
        },
      });
      setPhase("running");
    },
    [dmk, storage],
  );

  const onStart = useCallback(() => {
    const device =
      dmk
        .listConnectedDevices()
        .find(({ sessionId }) => sessionId === connectedDevice?.sessionId) ?? null;
    setConnectedDevice(device);

    if (!device) {
      return;
    }

    stopRun();
    const generation = resolveGenerationRef.current;

    setPhase("resolving");
    setErrorMessage(null);

    void (async () => {
      try {
        const result = await dmk.sendCommand({
          sessionId: device.sessionId,
          command: new GetOsVersionCommand(),
        });
        if (generation !== resolveGenerationRef.current) {
          return;
        }

        if (!isSuccessCommandResult(result)) {
          throw result.error;
        }

        if (result.data.isBootloader || result.data.isOsu) {
          startOrchestrator(device, []);
          return;
        }

        const resolvedOsUpdates = await executeResolveOsUpdatePath({
          dmk,
          sessionId: device.sessionId,
          unlockTimeout: 0,
        });
        if (generation !== resolveGenerationRef.current) {
          return;
        }

        if (resolvedOsUpdates.length === 0) {
          startOrchestrator(device, resolvedOsUpdates);
          return;
        }

        setPendingRun({ device, osUpdates: resolvedOsUpdates });
        setPhase("reviewing");
      } catch (error) {
        if (generation !== resolveGenerationRef.current) {
          return;
        }
        setPhase("error");
        setErrorMessage(formatUnknown(error));
      }
    })();
  }, [connectedDevice, dmk, startOrchestrator, stopRun]);

  const onConfirmStart = useCallback(() => {
    if (!pendingRun) {
      return;
    }
    setPendingRun(null);
    startOrchestrator(pendingRun.device, pendingRun.osUpdates);
  }, [pendingRun, startOrchestrator]);

  const whatsNew = useMemo<WhatsNew | null>(() => {
    const lastOsUpdate = pendingRun?.osUpdates.at(-1);
    return lastOsUpdate
      ? {
          name: lastOsUpdate.finalFirmware.name,
          version: lastOsUpdate.finalFirmware.version,
          notes: lastOsUpdate.osuFirmware.notes,
        }
      : null;
  }, [pendingRun]);

  const onOpenReleaseNotes = useCallback(() => {
    if (!pendingRun) {
      return;
    }
    openURL(OS_RELEASE_NOTES_URLS[pendingRun.device.modelId]);
  }, [pendingRun]);

  const onStop = useCallback(() => {
    stopRun();
    setPhase("stopped");
  }, [stopRun]);

  const onBack = useCallback(() => navigate(OS_UPDATES_DEBUG_ROUTES.hub), [navigate]);

  const isBusy = phase === "resolving" || phase === "reviewing" || phase === "running";
  useKeepScreenAwake(phase === "running");
  const shownBackup = connectedDevice === null ? undefined : backup;

  return {
    deviceId: connectedDevice?.id ?? null,
    sessionId: connectedDevice?.sessionId ?? null,
    deviceStatus: connectedDevice ? deviceStatus : null,
    isScanning,
    discoveredDevices,
    connectingDeviceId,
    canDisconnect: Boolean(connectedDevice),
    connectionErrorMessage: connectError ?? scanError,
    hasBackup: shownBackup !== undefined,
    backupAge: shownBackup ? formatAge(shownBackup.createdAt) : null,
    canStart: Boolean(connectedDevice) && !isBusy,
    canStop: isBusy,
    isBusy,
    phase,
    orchestratorRun,
    whatsNew,
    errorMessage,
    onBack,
    onToggleScan,
    onConnectDevice,
    onDisconnect,
    onSeedValidBackup,
    onSeedExpiredBackup,
    onRemoveBackup,
    onStart,
    onConfirmStart,
    onOpenReleaseNotes,
    onStop,
  };
}
