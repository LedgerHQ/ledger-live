import type { ConnectedDevice } from "@ledgerhq/device-management-kit";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type {
  DeviceOnboardingConnection,
  DeviceOnboardingConnector,
} from "@features/platform-device-onboarding";
import {
  ConnectDeviceUIStateTypes,
  DeviceManagementKitTransport,
  connectDevice,
  getDeviceManagementKit,
  mockserverIdentifier,
  webHidTransportIdentifier,
  type ConnectDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";
import {
  dmkToLedgerDeviceIdMap,
  type DeviceConnectionResult,
  type KnownDevice,
} from "@ledgerhq/live-dmk-shared";
import { Observable } from "rxjs";
import { markHostCreatedSession, markHostCreatedTransport, releaseTransport } from "./ports";

type CreateDeviceConnectorInput = {
  isMockServerEnabled: boolean;
};

export type DesktopDeviceOnboardingConnector = DeviceOnboardingConnector<Device> & {
  adopt(
    result: DeviceConnectionResult,
    options: { isNewSession: boolean },
  ): DeviceOnboardingConnection<Device>;
};

type TransportIdentifier = ConnectedDevice["transport"];

type ConnectEvent =
  | { type: "connected"; connection: DeviceOnboardingConnection<Device> }
  | { type: "failed"; reason: string; retry?: () => void };

function toLedgerDevice(device: Pick<ConnectedDevice, "id" | "name" | "modelId">): Device {
  return {
    deviceId: device.id,
    deviceName: device.name ?? null,
    modelId: dmkToLedgerDeviceIdMap[device.modelId],
    wired: true,
  };
}

function toConnection(
  dmk: ReturnType<typeof getDeviceManagementKit>,
  sessionId: string,
  device: Pick<ConnectedDevice, "id" | "name" | "modelId">,
): DeviceOnboardingConnection<Device> {
  return {
    dmk,
    sessionId,
    reportedName: device.name ?? null,
    device: toLedgerDevice(device),
  };
}

function noKnownDevice(): Observable<ConnectEvent> {
  return new Observable<ConnectEvent>(subscriber => {
    subscriber.next({ type: "failed", reason: "no-known-device" });
    subscriber.complete();
  });
}

function connectedSessionIds(): Set<string> {
  return new Set(
    getDeviceManagementKit()
      .listConnectedDevices()
      .map(d => d.sessionId),
  );
}

function toKnownDevice(expected: Device, transport: TransportIdentifier): KnownDevice {
  return {
    id: expected.deviceId,
    name: expected.deviceName ?? null,
    deviceModelId: expected.modelId,
    transport,
  };
}

export function createDeviceOnboardingConnector({
  isMockServerEnabled,
}: CreateDeviceConnectorInput): DesktopDeviceOnboardingConnector {
  // Transport each device connected through, so a reconnection targets the same transport.
  const transportByDeviceId = new Map<string, TransportIdentifier>();
  // The Ledger each device was connected as, so a reconnection can target it by id alone.
  const deviceById = new Map<string, Device>();

  function remember(device: ConnectedDevice) {
    transportByDeviceId.set(device.id, device.transport);
    deviceById.set(device.id, toLedgerDevice(device));
  }

  function firstConnection(): Observable<ConnectEvent> {
    return new Observable<ConnectEvent>(subscriber => {
      let cancelled = false;
      const sessionsBefore = connectedSessionIds();

      DeviceManagementKitTransport.open()
        .then(async transport => {
          // open() reuses a session that is already connected: that one is not ours to close.
          const isHostCreated = !sessionsBefore.has(transport.sessionId);
          if (isHostCreated) markHostCreatedTransport(transport);
          if (cancelled) {
            // The user left before the discovery finished: do not keep a session nobody owns.
            await releaseTransport(transport);
            return;
          }
          if (isHostCreated) markHostCreatedSession(transport.sessionId);
          const dmk = getDeviceManagementKit();
          const device = dmk.getConnectedDevice({ sessionId: transport.sessionId });
          remember(device);
          subscriber.next({
            type: "connected",
            connection: toConnection(dmk, transport.sessionId, device),
          });
        })
        .catch(() => {
          if (!cancelled) subscriber.next({ type: "failed", reason: "no-device-found" });
        })
        .finally(() => subscriber.complete());

      return () => {
        cancelled = true;
      };
    });
  }

  // `sameDeviceOnly`: a paired device must answer as itself. An update may reboot the device with a
  // new id, so that reconnection is validated by the run instead (isRebootedDevice).
  function reconnect(
    expected: Device,
    { sameDeviceOnly }: { sameDeviceOnly: boolean },
  ): Observable<ConnectEvent> {
    return new Observable<ConnectEvent>(subscriber => {
      const selectedDevices = new Set<string>();
      const fallbackTransport = isMockServerEnabled
        ? mockserverIdentifier
        : webHidTransportIdentifier;
      const transport = transportByDeviceId.get(expected.deviceId) ?? fallbackTransport;

      const sessionsBefore = connectedSessionIds();
      const subscription = connectDevice({
        dmk: getDeviceManagementKit(),
        knownDevices: [toKnownDevice(expected, transport)],
        isMockServerEnabled,
        // Only the expected model may be taken from a session already connected. Another device is
        // left to discovery, which only offers the expected device.
        canReuseConnectedSession: session =>
          dmkToLedgerDeviceIdMap[session.modelId] === expected.modelId,
        onConnected: result => {
          const sameModel =
            dmkToLedgerDeviceIdMap[result.connectedDevice.modelId] === expected.modelId;
          const sameTransport = result.connectedDevice.transport === transport;
          const matchesByModelOnly =
            transport === webHidTransportIdentifier && sameTransport && sameModel;
          // Non-WebHID transports have stable ids: reject another Ledger of the same model.
          if (
            sameDeviceOnly &&
            !matchesByModelOnly &&
            (!sameModel || !sameTransport || result.connectedDevice.id !== expected.deviceId)
          ) {
            if (!sessionsBefore.has(result.sessionId)) {
              void result.dmk.disconnect({ sessionId: result.sessionId }).catch(() => undefined);
            }
            subscriber.next({ type: "failed", reason: "wrong-device" });
            return;
          }
          if (!sessionsBefore.has(result.sessionId)) markHostCreatedSession(result.sessionId);
          // WebHID assigns a new random UUID on replug; keep the paired id so the run recognizes the same Ledger.
          const connectedDevice =
            sameDeviceOnly && matchesByModelOnly
              ? { ...result.connectedDevice, id: expected.deviceId }
              : result.connectedDevice;
          remember(connectedDevice);
          subscriber.next({
            type: "connected",
            connection: toConnection(result.dmk, result.sessionId, connectedDevice),
          });
        },
      }).subscribe({
        next: (state: ConnectDeviceUIState) => {
          switch (state.type) {
            case ConnectDeviceUIStateTypes.Discovering: {
              const available = state.devices.find(candidate => candidate.type === "available");
              if (available && !selectedDevices.has(available.knownDevice.id)) {
                selectedDevices.add(available.knownDevice.id);
                available.onSelect();
              }
              break;
            }
            case ConnectDeviceUIStateTypes.DiscoveryError:
            case ConnectDeviceUIStateTypes.ConnectionError:
              subscriber.next({
                type: "failed",
                reason: state.error.type,
                retry: state.retry,
              });
              break;
            case ConnectDeviceUIStateTypes.NoKnownDevice:
              subscriber.next({ type: "failed", reason: "no-known-device" });
              break;
            case ConnectDeviceUIStateTypes.UnknownError:
              subscriber.next({ type: "failed", reason: "unknown-error" });
              break;
          }
        },
        error: () => {
          subscriber.next({ type: "failed", reason: "Unable to connect to the device" });
        },
      });

      return () => subscription.unsubscribe();
    });
  }

  return {
    adopt({ dmk, sessionId, connectedDevice }, { isNewSession }) {
      if (isNewSession) markHostCreatedSession(sessionId);
      remember(connectedDevice);
      return toConnection(dmk, sessionId, connectedDevice);
    },
    connect({ expectedDevice, pairedDeviceId }) {
      if (expectedDevice) {
        return reconnect(expectedDevice, { sameDeviceOnly: false });
      }
      // A paired id names one device: when it is not known, no other device may stand in for it.
      if (pairedDeviceId !== undefined) {
        const knownDevice = deviceById.get(pairedDeviceId);
        return knownDevice ? reconnect(knownDevice, { sameDeviceOnly: true }) : noKnownDevice();
      }
      return firstConnection();
    },
  };
}
