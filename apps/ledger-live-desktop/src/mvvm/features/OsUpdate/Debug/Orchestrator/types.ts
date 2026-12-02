import type { DeviceStatus } from "@ledgerhq/device-management-kit";
import type { OsUpdatesOrchestratorProps } from "@features/platform-device-os-update";

export type OrchestratorRunPhase =
  | "idle"
  | "resolving"
  | "reviewing"
  | "running"
  | "stopped"
  | "error";

/** The last OS version the device will target, shown before the user starts the update. */
export type WhatsNew = {
  name: string;
  version: string;
  notes: string | null;
};

export type DebugDiscoveredDevice = {
  id: string;
  name: string;
  transport: string;
};

/** What the generic orchestrator component needs while a run is in progress. */
export type OrchestratorRun = Pick<
  OsUpdatesOrchestratorProps,
  "dmk" | "connectedDevice" | "osUpdates" | "backupStorage" | "onStop"
>;

export type OsUpdatesOrchestratorDebugViewModel = {
  deviceId: string | null;
  sessionId: string | null;
  deviceStatus: DeviceStatus | null;
  isScanning: boolean;
  discoveredDevices: DebugDiscoveredDevice[];
  connectingDeviceId: string | null;
  canDisconnect: boolean;
  connectionErrorMessage: string | null;
  hasBackup: boolean;
  backupAge: string | null;
  canStart: boolean;
  canStop: boolean;
  isBusy: boolean;
  phase: OrchestratorRunPhase;
  orchestratorRun: OrchestratorRun | null;
  whatsNew: WhatsNew | null;
  errorMessage: string | null;
  onBack: () => void;
  onToggleScan: () => void;
  onConnectDevice: (deviceId: string) => void;
  onDisconnect: () => void;
  onSeedValidBackup: () => void;
  onSeedExpiredBackup: () => void;
  onRemoveBackup: () => void;
  onStart: () => void;
  onConfirmStart: () => void;
  onOpenReleaseNotes: () => void;
  onStop: () => void;
};
