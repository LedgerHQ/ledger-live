import {
  type ConnectedDevice,
  type DeviceManagementKit,
  type GetOsVersionResponse,
} from "@ledgerhq/device-management-kit";
import type { OsUpdate } from "@domain/entity-device-os-update";
import type { DeviceBackupStorage } from "../../types/DeviceBackupStorage";
import type { PreChecksState } from "../../types/PreChecksState";
import type { OsUpdatesOrchestratorStateMachineActorRef } from "../orchestrator/types";
import type { DeviceSituationEvent } from "../shared/types";

export enum PreChecksNextAction {
  CreateBackup = "createBackup",
  PerformOsUpdates = "performOsUpdates",
  RestoreBackup = "restoreBackup",
  Completed = "completed",
}

export type PreChecksStateMachineInput = {
  dmk: DeviceManagementKit;
  connectedDevice: ConnectedDevice;
  osUpdates: OsUpdate[];
  storage: DeviceBackupStorage;
  parentRef: OsUpdatesOrchestratorStateMachineActorRef;
  unlockTimeout?: number;
};

export type PreChecksStateMachineContext = PreChecksStateMachineInput & {
  lastSentState: PreChecksState | null;
  lastAction: PreChecksStateMachineLastAction | null;
  /** An unexplained recovery happened since the last successful action. */
  hasUnexplainedRecovery: boolean;
  batteryPercentage: number;
  osVersion: GetOsVersionResponse | null;
  deprecatedApps: string[];
  error: unknown;
  nextAction: PreChecksNextAction | null;
  send: (params: PreChecksStateMachineEvent) => void;
};

export enum PreChecksStateMachineEventType {
  CANCEL = "CANCEL",
  RETRY = "RETRY",
  CONTINUE = "CONTINUE",
}

export type PreChecksStateMachineEvent =
  | {
      type: PreChecksStateMachineEventType.CANCEL;
    }
  | {
      type: PreChecksStateMachineEventType.RETRY;
    }
  | {
      type: PreChecksStateMachineEventType.CONTINUE;
    }
  | DeviceSituationEvent;

export type PreChecksStateMachineOutput = {
  nextAction: PreChecksNextAction;
  deprecatedApps: string[];
};

export enum PreChecksStateMachineLastAction {
  GetOsVersion = "getOsVersion",
  GetDeprecatedApps = "getDeprecatedApps",
  GetBatteryStatus = "getBatteryStatus",
}

export type BatteryStatus = {
  percentage: number;
  isCharging: boolean;
};
