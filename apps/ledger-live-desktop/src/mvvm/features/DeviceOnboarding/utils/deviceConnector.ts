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
import { dmkToLedgerDeviceIdMap, type KnownDevice } from "@ledgerhq/live-dmk-shared";
import { Observable } from "rxjs";
import { markHostCreatedSession, markHostCreatedTransport, releaseTransport } from "./ports";

type CreateDeviceConnectorInput = {
  isMockServerEnabled: boolean;
};

type TransportIdentifier = ConnectedDevice["transport"];

type ConnectEvent =
  | { type: "connected"; connection: DeviceOnboardingConnection<Device> }
  | { type: "failed"; reason: string; retry?: () => void };

function toConnection(
  dmk: ReturnType<typeof getDeviceManagementKit>,
  sessionId: string,
  device: Pick<ConnectedDevice, "id" | "name" | "modelId">,
): DeviceOnboardingConnection<Device> {
  return {
    dmk,
    sessionId,
    reportedName: device.name ?? null,
    device: {
      deviceId: device.id,
      deviceName: device.name ?? null,
      modelId: dmkToLedgerDeviceIdMap[device.modelId],
      wired: true,
    },
  };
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
}: CreateDeviceConnectorInput): DeviceOnboardingConnector<Device> {
  // Transport each device connected through, so a reconnection targets the same transport.
  const transportByDeviceId = new Map<string, TransportIdentifier>();

  function remember(device: ConnectedDevice) {
    transportByDeviceId.set(device.id, device.transport);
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

  function reconnect(expected: Device): Observable<ConnectEvent> {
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
          if (!sessionsBefore.has(result.sessionId)) markHostCreatedSession(result.sessionId);
          remember(result.connectedDevice);
          subscriber.next({
            type: "connected",
            connection: toConnection(result.dmk, result.sessionId, result.connectedDevice),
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
    connect({ expectedDevice }) {
      if (expectedDevice) {
        return reconnect(expectedDevice);
      }
      return firstConnection();
    },
  };
}
