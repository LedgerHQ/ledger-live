import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type {
  DeviceOnboardingConnection,
  DeviceOnboardingConnector,
} from "@features/platform-device-onboarding";
import {
  connectDevice,
  ConnectDeviceUIStateTypes,
  type ConnectDeviceUIState,
} from "@ledgerhq/live-dmk-mobile";
import {
  dmkToLedgerDeviceIdMap,
  type DeviceConnectionResult,
  type KnownDevice,
} from "@ledgerhq/live-dmk-shared";
import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { Observable } from "rxjs";
import { matchesPairedDevice, selectPairedKnownDevices } from "./pairedDevice";
import { selectKnownDevicesToReconnect } from "./reconnectDevices";

export function toOnboardingConnection(
  result: DeviceConnectionResult,
): DeviceOnboardingConnection<Device> {
  return {
    dmk: result.dmk,
    sessionId: result.sessionId,
    reportedName: result.connectedDevice.name ?? null,
    device: {
      deviceId: result.compatDeviceId,
      deviceName: result.compatDeviceName,
      modelId: dmkToLedgerDeviceIdMap[result.connectedDevice.modelId],
      wired: result.compatDeviceWired,
    },
  };
}

type CreateConnectorInput = {
  dmk: DeviceManagementKit | null;
  knownDevices: KnownDevice[];
  isMockServerEnabled: boolean;
};

export function createDeviceOnboardingConnector({
  dmk,
  knownDevices,
  isMockServerEnabled,
}: CreateConnectorInput): DeviceOnboardingConnector<Device> {
  return {
    connect: ({ pairedDeviceId, expectedDevice }) =>
      new Observable(subscriber => {
        if (!dmk) {
          subscriber.next({ type: "failed", reason: "Device Management Kit is unavailable" });
          return undefined;
        }
        const selectedDevices = new Set<string>();

        const handleState = (state: ConnectDeviceUIState) => {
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
            case ConnectDeviceUIStateTypes.ConnectionError: {
              const retry = state.retry;
              subscriber.next({
                type: "failed",
                reason: state.error.type,
                retry: retry
                  ? () => {
                      selectedDevices.clear();
                      retry();
                    }
                  : undefined,
              });
              break;
            }
            case ConnectDeviceUIStateTypes.NoKnownDevice:
              subscriber.next({ type: "failed", reason: "no-known-device" });
              break;
            case ConnectDeviceUIStateTypes.UnknownError:
              subscriber.next({ type: "failed", reason: "unknown-error" });
              break;
          }
        };

        const connected = async (result: DeviceConnectionResult) => {
          if (pairedDeviceId && !matchesPairedDevice(result.compatDeviceId, pairedDeviceId)) {
            await result.dmk.disconnect({ sessionId: result.sessionId }).catch(() => undefined);
            subscriber.next({ type: "failed", reason: "Unable to reconnect to the device" });
            return;
          }
          subscriber.next({ type: "connected", connection: toOnboardingConnection(result) });
        };

        const subscription = connectDevice({
          dmk,
          knownDevices:
            expectedDevice !== undefined
              ? selectKnownDevicesToReconnect(knownDevices, expectedDevice)
              : selectPairedKnownDevices(knownDevices, pairedDeviceId),
          isMockServerEnabled,
          onConnected: result => {
            void connected(result);
          },
        }).subscribe({
          next: handleState,
          error: () => {
            subscriber.next({ type: "failed", reason: "Unable to connect to the device" });
          },
        });
        return () => subscription.unsubscribe();
      }),
  };
}
