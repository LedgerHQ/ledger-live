import type { DeviceManagementKit, DeviceSessionId } from "@ledgerhq/device-management-kit";
import type { Observable } from "rxjs";
import type { DeviceOnboardingContext, DeviceOnboardingExitReason } from "./types";
import type { DeviceOnboardingActorSession } from "./useDeviceOnboardingActor";

export type OnboardingDevice = {
  readonly deviceId: string;
  readonly deviceName?: string | null;
  readonly modelId: string;
  readonly wired: boolean;
};

export type DeviceOnboardingConnection<TDevice extends OnboardingDevice = OnboardingDevice> = {
  readonly dmk: DeviceManagementKit;
  readonly sessionId: DeviceSessionId;
  readonly device: TDevice;
  readonly reportedName: string | null;
};

export type DeviceOnboardingConnectionEvent<TDevice extends OnboardingDevice = OnboardingDevice> =
  | { readonly type: "connected"; readonly connection: DeviceOnboardingConnection<TDevice> }
  | { readonly type: "failed"; readonly reason: string; readonly retry?: () => void };

export type DeviceOnboardingConnectRequest<TDevice extends OnboardingDevice = OnboardingDevice> = {
  readonly pairedDeviceId?: string;
  /** Set while the device reboots after an OS update: `null` when the device is not known. */
  readonly expectedDevice?: TDevice | null;
};

export type DeviceOnboardingConnector<TDevice extends OnboardingDevice = OnboardingDevice> = {
  connect(
    request: DeviceOnboardingConnectRequest<TDevice>,
  ): Observable<DeviceOnboardingConnectionEvent<TDevice>>;
};

export type DeviceOnboardingStatus = "idle" | "connecting" | "running" | "exited";

export type DeviceOnboardingSessionDevice = {
  readonly name: string;
  readonly modelId: string;
  readonly sessionId: string;
  readonly wired: boolean;
};

export type DeviceOnboardingLeave = (
  reason: DeviceOnboardingExitReason,
  context: DeviceOnboardingContext,
) => void;

export type OnboardingRun<TDevice extends OnboardingDevice = OnboardingDevice> = Pick<
  DeviceOnboardingActorSession,
  "state" | "context" | "snapshot" | "exit" | "sendableEvents" | "send" | "actorRef" | "portsRef"
> & {
  status: DeviceOnboardingStatus;
  /** Null while `running` means the transport went away, which re-enables Connect. */
  device: DeviceOnboardingSessionDevice | null;
  /** Set when the host failed to connect a device or to start the flow. */
  error: string | null;
  connect: (pairedDeviceId?: string) => void;
  adopt: (connection: DeviceOnboardingConnection<TDevice>) => void;
  discard: () => void;
  reset: () => void;
  liveDevice: TDevice | null;
  reconnectAfterUpdate: (result?: { updated?: boolean }) => void;
  abortFirmwareReconnect: () => void;
};
